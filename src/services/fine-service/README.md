# fine-service

**Component:** Fine service · **Port:** 3005 · **Owner:** M5 (Documentation & Baseline Librarian)

## Responsibility

Fine calculation and sandbox/mock payment adapter

## Ownership

- **Tables (Prisma):** Fine, Payment
- **Planned endpoints:** GET /api/fines, POST /api/fines/assess, POST /api/payments/initiate, POST /api/payments/:reference/confirm
- **Events:** Consumes loan.overdue; publishes fine.assessed, fine.paid

## Current scaffold

This service currently exposes `GET /health` returning `{ status: "ok", service: "fine-service", timestamp }`.
Domain modules, controllers, DTOs, Prisma repositories, Redis event handlers, tests, and contract files are added on the owning member's component branch.

## Commands

```bash
pnpm --filter @libtrack/fine-service build
pnpm --filter @libtrack/fine-service start:dev
pnpm --filter @libtrack/fine-service test
```
