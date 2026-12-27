# Integration & Contract Tests

Runnable cross-component contract checks live here and run in GitHub Actions through
`pnpm test:integration` (Node's built-in test runner, no external test framework).

## Current suites

- `contract-validation.test.mjs` (`pnpm test:integration`)
  - verifies all 7 OpenAPI 3 contracts exist and use bearer JWT security + 401/403 responses;
  - verifies every Next.js `/api/*` rewrite maps to a documented OpenAPI path prefix;
  - verifies the AsyncAPI 2.6 `libtrack:events` Redis Stream channel documents every event in
    `EVENT_NAMES` with producers, consumers, envelope and event-specific payload schemas;
  - verifies `openapi-report.yaml` exposes `csv`, `pdf` and `xlsx` report exports.
- `src/services/fine-service/src/fines/fines.event-flow.spec.ts` (`pnpm test`, CI provides Redis service)
  - **executable cross-component event-flow test**: publishes a `loan.returned` event using the
    shared `EventsService` (the same publisher used by `circulation-service`) to real Redis
    Streams DB 15, then the real `FinesEventConsumer` reads it from the `fine-service` consumer
    group and invokes `assessFine` with `overdueDays: 6`, `reason: 'Overdue return'`.
  - GitHub Actions starts `redis:7-alpine` as a service container for the quality job.

## Live cross-service verification

The following flows were verified against the running Docker/local stack during development and
are automated where practical:

1. **Borrow / reserve → event → notification**
   - `circulation-service` publishes `loan.created` and `reservation.ready` to Redis Stream
     `libtrack:events`; `notification-service` consumes the group and creates in-app notifications.
   - API smoke check: `/api/loans`, `/api/reservations`, `/api/notifications`.
2. **Overdue return → fine → sandbox payment → receipt**
   - `circulation-service` emits `loan.returned` with `overdueDays`; `fine-service` consumes it and
     assesses a deterministic 10.00 ETB/day fine; `/api/payments/initiate` + `/confirm` completes a
     mock payment and emits `fine.paid`; notification service records the receipt.
3. **Report export**
   - `GET /api/reports/export?report=overview|loans|fines&format=csv|pdf|xlsx` returns valid
     CSV, PDF 1.4 and XLSX (ZIP) files; the PDF/XLSX outputs were opened/validated with
     `pdftoppm`/`file` and LibreOffice and downloaded through `tests/e2e/ui_smoke.py`.
4. **Auth/RBAC and admin**
   - JWT login, protected routes, role-restricted reports/users, user role updates and self-lock
     safety were exercised through the web UI and API.

For a full end-to-end run, start the stack with `docker compose up --build`, run
`python3 tests/e2e/ui_smoke.py` (see `tests/e2e/README.md`), and use the demo accounts in
`src/database/README.md`.
