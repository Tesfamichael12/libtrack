# fine-service (C5)

**Component:** Fine Assessment & Sandbox Payment Adapter · **Port:** 3005 · **Owner:** Yonas (`yonassolomon`)

NestJS + TypeScript + Prisma service for LibTrack overdue fines and deterministic sandbox payment processing.

## Responsibilities

- Assess overdue fines: `amount = overdueDays × FINE_DAILY_RATE` (default 10)
- Idempotent assessment per loan (no duplicate fines)
- Waive pending fines
- Initiate sandbox/mock payments using the `PaymentGateway` adapter interface
- Confirm sandbox payments and atomically update fine status to `PAID`
- Ownership checks for `PATRON` users
- Consume `loan.returned` / `loan.overdue` events with overdue days to auto-assess fines
- Audit and publish `fine.assessed`, `fine.paid` events
- Health endpoint `/health`

## Endpoints

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |
| GET | `/api/fines` | LIBRARIAN, ADMIN |
| GET | `/api/fines/me` | PATRON, LIBRARIAN, ADMIN |
| POST | `/api/fines/assess` | LIBRARIAN, ADMIN |
| GET | `/api/fines/:id` | LIBRARIAN, ADMIN |
| POST | `/api/fines/:id/waive` | LIBRARIAN, ADMIN |
| POST | `/api/payments/initiate` | PATRON (own fine), LIBRARIAN, ADMIN |
| GET | `/api/payments/:reference` | PATRON (own), LIBRARIAN, ADMIN |
| POST | `/api/payments/:reference/confirm` | PATRON (own), LIBRARIAN, ADMIN |

Contract: [`docs/contracts/openapi-fine.yaml`](../../../docs/contracts/openapi-fine.yaml)

## Payment adapter

- Interface: `PaymentGateway` (`src/fines/payment-gateway.interface.ts`)
- Default provider: `MockPaymentGateway` (`provider = mock`)
- No real payment network, credentials, or real money are used.

## Events

- Consumes: `loan.returned`, `loan.overdue` (consumer group `fine-service`)
- Publishes: `fine.assessed`, `fine.paid` to Redis Stream `libtrack:events`

## Environment variables

`FINE_DAILY_RATE` (default `10`), `PAYMENT_PROVIDER` (default `mock`), `DATABASE_URL`, `REDIS_URL`.

## Commands

```bash
pnpm --filter @libtrack/fine-service build
pnpm --filter @libtrack/fine-service typecheck
pnpm --filter @libtrack/fine-service test
```
