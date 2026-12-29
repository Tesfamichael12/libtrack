# notification-service (C6)

**Component:** Event-Driven Notification Service · **Port:** 3006 · **Owner:** Thressa (`Thressamenilekk`)

NestJS + TypeScript + Prisma service that consumes LibTrack events from Redis Streams, stores in-app notifications, and sends mock email to Mailpit.

## Responsibilities

- Consume Redis Stream `libtrack:events` with consumer group `notification-service`
- Map events to user-friendly templates:
  - `patron.registered`, `loan.created`, `loan.returned`, `loan.due_soon`, `loan.overdue`, `fine.assessed`, `fine.paid`, `reservation.ready`
- Persist `Notification` records for the recipient (`userId` / `patronId`)
- Send mock email through Mailpit SMTP (no real email)
- List authenticated user's notifications, unread count, mark as read with ownership checks
  - Authenticated patrons resolve their own `patronId` via `patron-service` `GET /api/patrons/me` (bearer token forwarded); staff notifications are owned by `userId`
  - Event notifications use recipient fields supplied in the event payload; notification-service never reads the `patrons` table
- Health endpoint `/health`

## Endpoints

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |
| GET | `/api/notifications` | PATRON, LIBRARIAN, ADMIN (own notifications) |
| GET | `/api/notifications/unread-count` | PATRON, LIBRARIAN, ADMIN |
| PATCH | `/api/notifications/:id/read` | Owner (PATRON, LIBRARIAN, ADMIN) |

Contract: [`docs/contracts/openapi-notification.yaml`](../../../docs/contracts/openapi-notification.yaml)

## Event consumer & mock email

- Consumer group: `notification-service`
- Events envelope parsed by `@libtrack/service-kit` `EventsService`
- Mock SMTP via `nodemailer` to `MAILPIT_SMTP_HOST:MAILPIT_SMTP_PORT` (Mailpit inbox UI at `http://localhost:8025`)
- Email delivery failure still keeps the in-app notification record (status `FAILED`)

## Environment variables

`REDIS_URL`, `DATABASE_URL`, `PATRON_SERVICE_URL` (default `http://localhost:3002`), `MAILPIT_SMTP_HOST` (default `localhost`), `MAILPIT_SMTP_PORT` (default `1025`), `MAIL_FROM` (default `LibTrack <no-reply@libtrack.test>`).

## Data ownership

- `Notification` table only (no cross-service table reads)
- Patron identity for ownership queries comes from the `patron-service` REST interface; event recipient fields come from the event payload.

## Commands

```bash
pnpm --filter @libtrack/notification-service build
pnpm --filter @libtrack/notification-service typecheck
pnpm --filter @libtrack/notification-service test
```
