# auth-service

**Component:** Auth service · **Port:** 3001 · **Owner:** M1 (Configuration Manager)

## Responsibility

Authentication, JWT login/verify, RBAC, and audit log

## Ownership

- **Tables (Prisma):** User, AuditLog
- **Planned endpoints:** POST /api/auth/register, POST /api/auth/login, GET /api/auth/verify, GET /api/users, PATCH /api/users/:id/role
- **Events:** Consumes none; publishes audit-related events as needed

## Current scaffold

This service currently exposes `GET /health` returning `{ status: "ok", service: "auth-service", timestamp }`.
Domain modules, controllers, DTOs, Prisma repositories, Redis event handlers, tests, and contract files are added on the owning member's component branch.

## Commands

```bash
pnpm --filter @libtrack/auth-service build
pnpm --filter @libtrack/auth-service start:dev
pnpm --filter @libtrack/auth-service test
```
