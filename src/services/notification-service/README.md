# notification-service

**Component:** Notification service · **Port:** 3006 · **Owner:** M6 (Integration & Promotion Lead)

## Responsibility

Event-driven in-app and mock email notifications and reminders

## Ownership

- **Tables (Prisma):** Notification
- **Planned endpoints:** GET /api/notifications, PATCH /api/notifications/:id/read
- **Events:** Consumes patron.registered, loan.created, loan.due_soon, loan.overdue, loan.returned, reservation.ready, fine.assessed, fine.paid

## Current scaffold

This service currently exposes `GET /health` returning `{ status: "ok", service: "notification-service", timestamp }`.
Domain modules, controllers, DTOs, Prisma repositories, Redis event handlers, tests, and contract files are added on the owning member's component branch.

## Commands

```bash
pnpm --filter @libtrack/notification-service build
pnpm --filter @libtrack/notification-service start:dev
pnpm --filter @libtrack/notification-service test
```
