# patron-service

**Component:** Patron service · **Port:** 3002 · **Owner:** M2 (CCB Chair)

## Responsibility

Patron membership profiles and borrowing eligibility

## Ownership

- **Tables (Prisma):** Patron
- **Planned endpoints:** GET/POST /api/patrons, GET/PATCH /api/patrons/:id, GET /api/patrons/:id/eligibility
- **Events:** Publishes patron.registered

## Current scaffold

This service currently exposes `GET /health` returning `{ status: "ok", service: "patron-service", timestamp }`.
Domain modules, controllers, DTOs, Prisma repositories, Redis event handlers, tests, and contract files are added on the owning member's component branch.

## Commands

```bash
pnpm --filter @libtrack/patron-service build
pnpm --filter @libtrack/patron-service start:dev
pnpm --filter @libtrack/patron-service test
```
