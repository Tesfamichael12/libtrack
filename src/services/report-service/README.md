# report-service (C7)

**Component:** Report Management Service · **Port:** 3007 · **Owner:** Wendemagegn (`wende12github`)

NestJS + TypeScript + Prisma read-only reporting service for LibTrack.

## v1.0 scope

- Library overview metrics (books, copies, patrons, active/overdue loans, unpaid/collected fines)
- Loan report rows with status/patron filters
- Fine report rows with status/patron filters and latest successful payment reference
- CSV export for `overview`, `loans`, and `fines`
- Role-restricted access (`LIBRARIAN`, `ADMIN`)
- Health endpoint `/health`

> CR-002 (v1.1) will extend this component with advanced report filters (date range + categories/status) and PDF/XLSX export.

## Endpoints

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |
| GET | `/api/reports/overview` | LIBRARIAN, ADMIN |
| GET | `/api/reports/loans?status=&patronId=&limit=&offset=` | LIBRARIAN, ADMIN |
| GET | `/api/reports/fines?status=&patronId=` | LIBRARIAN, ADMIN |
| GET | `/api/reports/export?report=overview|loans|fines&format=csv&status=&patronId=` | LIBRARIAN, ADMIN |

Contract: [`docs/contracts/openapi-report.yaml`](../../../docs/contracts/openapi-report.yaml)

## Data access

Read-only queries only against report-owned read-model views created in migration
`20261228000000_report_read_models`:
- `report_overview` — aggregated metrics
- `report_loans` — joined loan/patron/copy/book rows with overdue days
- `report_fines` — joined fine/patron rows with latest successful payment reference

`ReportsService` never queries operational tables directly; the views are the reporting boundary.

## CSV export

- Escapes commas, quotes, and newlines per RFC-style CSV quoting
- Returns `Content-Type: text/csv; charset=utf-8`
- Returns `Content-Disposition: attachment; filename="libtrack-report.csv"`

## Commands

```bash
pnpm --filter @libtrack/report-service build
pnpm --filter @libtrack/report-service typecheck
pnpm --filter @libtrack/report-service test
```
