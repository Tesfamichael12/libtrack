# report-service

**Component:** Report service · **Port:** 3007 · **Owner:** M7 (Traceability & Reporting Lead)

## Responsibility

Operational and financial reports with filters and CSV/PDF/XLSX export

## Ownership

- **Tables (Prisma):** Read-only queries / report views
- **Planned endpoints:** GET /api/reports/overview, GET /api/reports/loans, GET /api/reports/fines, GET /api/reports/export
- **Events:** Consumes events for read-model/statistics where needed

## Current scaffold

This service currently exposes `GET /health` returning `{ status: "ok", service: "report-service", timestamp }`.
Domain modules, controllers, DTOs, Prisma repositories, Redis event handlers, tests, and contract files are added on the owning member's component branch.

## Commands

```bash
pnpm --filter @libtrack/report-service build
pnpm --filter @libtrack/report-service start:dev
pnpm --filter @libtrack/report-service test
```
