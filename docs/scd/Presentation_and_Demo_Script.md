# LibTrack — 15-Minute Presentation & Live Demo Script

**Course:** SWEG5107 Software Component Design — Group 7 Code Worriors  
**Total:** 15 minutes (≈10 min presentation + ≈5 min live demo; keep 2 min buffer for questions)

## Before you present

1. Start infrastructure and services (or verify the already-running stack):
   - `docker compose up -d postgres redis mailpit db-migrate auth-service patron-service catalog-service circulation-service fine-service notification-service report-service web`
   - Or during development: backend services on `3001–3007`, web on `3000`; confirm `/health` returns `200`.
2. Open browser tabs:
   - `http://localhost:3000` (Landing)
   - `http://localhost:3000/login` (demo accounts)
   - `http://localhost:8025` (Mailpit inbox)
   - `http://localhost:3000/reports` (after admin login)
3. Reset demo data if needed: `pnpm --filter @libtrack/database seed`.
4. Backup artifacts to show if live environment fails:
   - `docs/design/UI_Mockups.pdf`
   - `docs/design/UML_Component_Diagram.png`
   - `docs/contracts/asyncapi-events.yaml`
   - `docs/scd/SCD_Final_Report.md`
   - Recording/screenshot of demo flow.

## Speaker plan (7 members)

| Time | Member / role | Topic | Key evidence to show |
|---|---|---|---|
| 0:00–1:30 | Tesfamichael (auth + lead) | Problem, scope, team ownership, tool plan | `docs/scd/SCD_Final_Report.md` §1–2; `docs/scd/Tool_Plan.md`; GitHub repo/PRs |
| 1:30–3:30 | Yabets (catalog) | Component design + catalog/copy model | UML diagram; `openapi-catalog.yaml`; catalog service |
| 3:30–5:30 | Seid (patron) | Membership and eligibility rules | `openapi-patron.yaml`; eligibility call (`maxActiveLoans = 3`) |
| 5:30–7:30 | Selamawit (circulation) | Loans/holds state machine + synchronous calls + event publishing | `circulation.service.ts`; `loan.created`, `loan.returned`, `reservation.ready` |
| 7:30–9:30 | Yonas (fine/payment) | Fine calculation + reusable sandbox payment adapter | `@libtrack/payment-adapter` (`MockPaymentGateway` default; opt-in Stripe test mode); 10 ETB/day; `/api/fines/assess`; `/api/payments/*` |
| 9:30–11:00 | Thressa (notification) | Event-driven consumer + templates + Mailpit | `notification.templates.ts`; `notifications.event-consumer.ts`; Mailpit tab |
| 11:00–12:00 | Wendemagegn (report/contracts) | Report management + contracts + reuse | PDF/XLSX export; `openapi-report.yaml` v1.1.0; `asyncapi-events.yaml`; contract test |
| 12:00–15:00 | Whole team, led by Tesfamichael | Live demo + Q&A | Demo flow below |

## Live demo flow (≈5 minutes)

1. **Landing + sign-in (30s):** show `http://localhost:3000`, editorial landing page and demo
   account chooser; sign in as **Admin** (`admin@libtrack.test` / `LibTrack@2026`).
2. **Admin dashboard (30s):** sidebar stays fixed while scrolling; show real seeded counts
   (4 titles, 7 copies, 2 patrons, 2 active loans, 1 overdue, 60.00 ETB outstanding).
3. **Admin role control (35s):** open **Users & Roles**; show disabled self row (cannot demote or
   deactivate own account), change a role/access for another account and revert; success message
   and audit-backed API response.
4. **Catalog + Patrons (45s):** catalog search filter and copy ledger; **Patrons** →
   click **Eligibility** for Abebe Kebede to show eligible standing; note Selamawit's overdue
   loan/pending fine.
5. **Circulation (45s):** show loans ledger and reservation queue; explain real seeded statuses
   and Return/Renew/Mark ready/Cancel actions; mention Redis events on each command.
6. **Fines + sandbox payment (40s):** show staff fines ledger (60.00 ETB overdue fine from 6 days
   × 10.00 ETB/day; paid 20.00 ETB with reference `PAY-DEMO-PAID-001`). Sign in as Patron
   (`patron@libtrack.test`) in a second tab; open **Fines & Payments**, show **Pay sandbox**
   (optional: execute; it creates a mock reference and receipt), then **Notifications** to show
   the unread notice and **Mark read**.
7. **Reports export (60s):** sign back in as Admin, open **Reports**; show filters and overview
   values; choose **Report = Overview/Loans/Fines** and **Format = PDF/XLSX/CSV**, click
   **Download**; open the downloaded PDF/XLSX (or show pre-downloaded copies in
   `/tmp/libtrack-*.pdf` / `.xlsx`).
8. **Mailpit + contracts (30s):** open `http://localhost:8025` to show mock email capture; show
   `asyncapi-events.yaml` or the contract test output (`pnpm test:integration`) and UML diagram.
9. **Close (20s):** summarize SCD Section 5 compliance and future CRs (QR labels, graceful
   reminders, advanced report filters).

## Quick commands / checks to mention

```bash
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
```

- Contract suite: `tests/integration/contract-validation.test.mjs` — 5 tests.
- Report export check: `GET /api/reports/export?report=overview&format=pdf|xlsx|csv`.
- Seeded credentials: `admin@libtrack.test`, `librarian@libtrack.test`,
  `patron@libtrack.test`, `abebe@libtrack.test` — password `LibTrack@2026`.

## Anticipated questions

- **Why hybrid composition?** Synchronous UI requests need immediate responses; side effects
  (notifications, fine assessment, receipts) are decoupled via Redis events.
- **Why a shared database?** One PostgreSQL instance keeps the academic demo reproducible, but
  each service owns its tables and never reads another service's operational tables: synchronous
  reads use REST interfaces and reports use report-owned read-model views; production can split
  databases without changing the OpenAPI/AsyncAPI contracts.
- **How is reuse justified?** Better Auth, NestJS, Prisma, Redis, Mailpit, Next.js/Tailwind and
  Docker are evaluated against the actual SCD Chapter 5 concepts (stable reusable interfaces,
  REST web-service characteristics, microservice characteristics and trade-offs) in
  `Chapter5_Reuse_Evaluation.md`; custom exporters were chosen after evaluating heavier libraries.
- **What about CRs?** CR-001 (QR labels), CR-003 (scheduler/grace), and CR-002 follow-ups
  (advanced date/category report filters) are documented as future changes; PDF/XLSX export is
  already delivered for SCD's report common feature.

## If the demo cannot run live

- Open `docs/design/UI_Mockups.pdf` for all 15 screens, `UML_Component_Diagram.png` for the
  component design, and the test/build outputs in `docs/scd/SCD_Final_Report.md` §5.2.
- Keep a **recorded 60–90 second backup demo video** (screen-record the same live-demo flow:
  admin login → dashboard → catalog/patrons eligibility → circulation → fines/payment →
  reports PDF/XLSX → Mailpit) on the presenter laptop, and a pre-recorded local copy of the
  downloaded PDF/XLSX files. Rehearse the floor move and narration once with the timer before
  the session, and use the recording if services or Wi-Fi fail.
- Explain each seeded flow verbally using the demo accounts and the report's demo guide.
