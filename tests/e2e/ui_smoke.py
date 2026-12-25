#!/usr/bin/env python3
"""LibTrack UI smoke + screenshot check (requires the running web app and API stack).

Usage:
    python3 tests/e2e/ui_smoke.py
    SCREENSHOT_DIR=docs/design/screenshots python3 tests/e2e/ui_smoke.py

Environment:
    BASE_URL  default http://127.0.0.1:3000
    CHROME_PATH default /usr/bin/google-chrome
    SCREENSHOT_DIR optional directory for full-page screenshots

Requires Python package `playwright` (already used during development) and Chrome/Chromium.
The flow is read-only apart from normal login/lastLogin audit records and optional downloads.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3000").rstrip("/")
CHROME = os.environ.get("CHROME_PATH", "/usr/bin/google-chrome")
SHOTS = os.environ.get("SCREENSHOT_DIR")
DEMO_PASSWORD = "LibTrack@2026"

if SHOTS:
    Path(SHOTS).mkdir(parents=True, exist_ok=True)


def shot(page, name):
    if SHOTS:
        page.screenshot(path=str(Path(SHOTS) / f"{name}.png"), full_page=True)


def login(page, email):
    page.goto(f"{BASE}/login", wait_until="networkidle")
    page.fill("#email", email)
    page.fill("#password", DEMO_PASSWORD)
    page.click("button[type=submit]")
    page.wait_for_url("**/dashboard", timeout=15000)
    page.wait_for_load_state("networkidle")


def main():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME, headless=True, args=["--no-sandbox"])
        context = browser.new_context(viewport={"width": 1440, "height": 1000}, accept_downloads=True)
        page = context.new_page()
        page.on("console", lambda m: errors.append(f"{page.url} console {m.type}: {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(f"{page.url} pageerror: {e}"))

        # Public pages
        for path, name, marker in [
            ("/", "landing", "Read beyond"),
            ("/login", "login", "Welcome back."),
            ("/register", "register", "Create account."),
        ]:
            page.goto(BASE + path, wait_until="networkidle")
            assert marker in page.locator("body").inner_text(), f"{path} missing {marker}"
            shot(page, name)

        # Admin flow
        login(page, "admin@libtrack.test")
        assert "Welcome, Addis Admin." in page.locator("body").inner_text()
        shot(page, "admin-dashboard")

        for path, title in [
            ("/dashboard", "Dashboard"),
            ("/catalog", "Catalog"),
            ("/patrons", "Patron Management"),
            ("/circulation", "Circulation"),
            ("/fines", "Fines & Sandbox Payments"),
            ("/notifications", "Notifications"),
            ("/reports", "Reports"),
            ("/users", "Users & Roles"),
        ]:
            page.goto(BASE + path, wait_until="networkidle")
            assert path.split("/")[-1].lower() in page.url, f"unexpected redirect from {path}"
            assert title.split()[0].lower() in page.locator("body").inner_text().lower(), f"{path} title missing"

        # Sticky sidebar + top bar verification under page scroll
        page.goto(BASE + "/catalog", wait_until="networkidle")
        page.wait_for_timeout(400)
        aside = page.locator("aside").first
        header = page.locator("header").first
        assert abs(aside.bounding_box()["y"]) < 2, "sidebar not at viewport top before scroll"
        page.evaluate("window.scrollTo(0, 900)")
        page.wait_for_timeout(250)
        assert abs(aside.bounding_box()["y"]) < 2, "sidebar scrolled with page"
        assert abs(header.bounding_box()["y"]) < 2, "top bar scrolled with page"
        shot(page, "admin-catalog")
        page.evaluate("window.scrollTo(0, 0)")

        # Catalog filter
        page.fill("#catalog-search", "Clean Code")
        page.get_by_role("button", name="Search").click()
        page.wait_for_timeout(500)
        assert page.locator("article").count() == 1, "catalog search filter failed"

        # Eligibility read-only check
        page.goto(BASE + "/patrons", wait_until="networkidle")
        page.get_by_role("button", name="Eligibility").first.click()
        page.wait_for_timeout(500)
        assert ("Eligible to borrow" in page.locator("body").inner_text()
                or "Not eligible to borrow" in page.locator("body").inner_text()), "eligibility result missing"

        # Report download flow (PDF + XLSX)
        page.goto(BASE + "/reports", wait_until="networkidle")
        page.wait_for_timeout(500)
        shot(page, "admin-reports")
        page.select_option("#export-report", "loans")
        for fmt, expected in [("pdf", "libtrack-loans-report.pdf"), ("xlsx", "libtrack-loans-report.xlsx")]:
            page.select_option("#export-format", fmt)
            with page.expect_download() as info:
                page.get_by_role("button", name=f"Download {fmt.upper()}").click()
            download = info.value
            assert download.suggested_filename == expected, f"unexpected filename {download.suggested_filename}"
            path = download.path()
            assert path and os.path.getsize(path) > 1000, f"{fmt} export was empty"
            if fmt == "pdf":
                with open(path, "rb") as fh:
                    assert fh.read(5) == b"%PDF-"
            else:
                with open(path, "rb") as fh:
                    assert fh.read(2) == b"PK"

        # Patron flow
        pcontext = browser.new_context(viewport={"width": 1440, "height": 1000})
        patron = pcontext.new_page()
        patron.on("console", lambda m: errors.append(f"{patron.url} console {m.type}: {m.text}") if m.type == "error" else None)
        patron.on("pageerror", lambda e: errors.append(f"{patron.url} pageerror: {e}"))
        login(patron, "patron@libtrack.test")
        assert "Welcome, Selamawit" in patron.locator("body").inner_text()
        shot(patron, "patron-dashboard")
        for path, marker in [
            ("/catalog", "Catalog & copy inventory"),
            ("/patrons", "My membership"),
            ("/circulation", "Circulation & holds"),
            ("/fines", "My fines"),
            ("/notifications", "Notifications"),
        ]:
            patron.goto(BASE + path, wait_until="networkidle")
            assert marker.lower() in patron.locator("body").inner_text().lower(), f"{path} missing {marker}"
            if path == "/fines":
                shot(patron, "patron-fines")

        browser.close()

    if errors:
        print("UI smoke console/page errors:\n" + "\n".join(errors), file=sys.stderr)
        raise SystemExit(1)
    print("UI smoke checks passed: public, admin, sticky shell, catalog filter, eligibility, PDF/XLSX export, patron routes")


if __name__ == "__main__":
    main()
