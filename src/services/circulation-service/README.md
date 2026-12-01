# circulation-service

**Component:** Circulation service · **Port:** 3004 · **Owner:** M4 (QA & Audit Lead)

## Responsibility

Borrow, return, renew, reserve/hold workflow, due dates, and overdue scheduling

## Ownership

- **Tables (Prisma):** Loan, Reservation
- **Planned endpoints:** POST /api/loans, POST /api/loans/:id/return, POST /api/loans/:id/renew, POST /api/reservations, GET /api/loans
- **Events:** Publishes loan.created, loan.due_soon, loan.overdue, loan.returned, reservation.ready

## Current scaffold

This service currently exposes `GET /health` returning `{ status: "ok", service: "circulation-service", timestamp }`.
Domain modules, controllers, DTOs, Prisma repositories, Redis event handlers, tests, and contract files are added on the owning member's component branch.

## Commands

```bash
pnpm --filter @libtrack/circulation-service build
pnpm --filter @libtrack/circulation-service start:dev
pnpm --filter @libtrack/circulation-service test
```
