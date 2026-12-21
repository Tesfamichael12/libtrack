# End-to-End UI Smoke Test

`ui_smoke.py` is an executable Playwright + Chrome smoke test for the running LibTrack web app.

## Prerequisites

- Web app and services running (`docker compose up --build`, or local services on ports `3001–3007`
  and `pnpm --filter @libtrack/web start`).
- Seeded database (`pnpm --filter @libtrack/database seed`).
- Python Playwright installed (`python3 -c "import playwright"`) and Chrome/Chromium available at
  `/usr/bin/google-chrome` (override with `CHROME_PATH`).

## Run

```bash
# default base URL http://127.0.0.1:3000
python3 tests/e2e/ui_smoke.py

# also write full-page screenshots into docs/design/screenshots/
SCREENSHOT_DIR=docs/design/screenshots python3 tests/e2e/ui_smoke.py
```

## What it verifies

- Public pages render (`/`, `/login`, `/register`).
- Admin login + all admin routes (`/dashboard`, `/catalog`, `/patrons`, `/circulation`, `/fines`,
  `/notifications`, `/reports`, `/users`).
- Sidebar and top bar stay at the viewport top while the page scrolls.
- Catalog search filter returns the expected title.
- Patron eligibility check returns a readable eligible/not-eligible result.
- Report export downloads PDF and XLSX files with valid magic bytes and expected filenames.
- Patron login + patron routes (`/dashboard`, `/catalog`, `/patrons`, `/circulation`, `/fines`,
  `/notifications`).
- No browser console errors or uncaught page errors.

The flow is read-only apart from normal login audit records and temporary downloaded files.
