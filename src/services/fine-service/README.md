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
| GET | `/api/fines/patron/:patronId/pending-count` | LIBRARIAN, ADMIN |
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

- Reusable adapter package: `@libtrack/payment-adapter` (`src/packages/payment-adapter`)
- Interface: `PaymentGateway` (`src/packages/payment-adapter/src/payment-gateway.interface.ts`)
- Default provider: `MockPaymentGateway` (`provider = mock`) — deterministic, offline, no network
- Optional provider: **`StripePaymentGateway`** (`provider = stripe`) — **Stripe test mode only**, selected with `PAYMENT_PROVIDER=stripe`
  - Requires `PAYMENT_SANDBOX=true` and a test secret key beginning `sk_test_...` in `STRIPE_SECRET_KEY`
  - Refuses live keys (`sk_live_...`) and non-sandbox mode, so real money can never move
  - Creates a Stripe test PaymentIntent on `initiate` and confirms with the Stripe test payment method (`pm_card_visa` by default)
  - Uses Stripe REST API via Node `fetch`; no additional SDK dependency
  - `STRIPE_CURRENCY` defaults to `usd` (test-mode synthetic amounts 1:1 from fine amount × 100 smallest units); `STRIPE_TEST_PAYMENT_METHOD` defaults to `pm_card_visa`
- Both providers sit behind the same `/api/payments/*` contract, `PaymentProfile.provider`, and `fine.paid` event. No real charges, card details, or real credentials are used.

## Events

- Consumes: `loan.returned`, `loan.overdue` (consumer group `fine-service`)
- Publishes: `fine.assessed`, `fine.paid` to Redis Stream `libtrack:events`

## Environment variables

`FINE_DAILY_RATE` (default `10`), `PAYMENT_PROVIDER` (`mock` default, or `stripe`), `PAYMENT_SANDBOX` (`true`), `STRIPE_SECRET_KEY` (test key only, optional), `STRIPE_CURRENCY` (default `usd`), `STRIPE_TEST_PAYMENT_METHOD` (default `pm_card_visa`), `PATRON_SERVICE_URL` (default `http://localhost:3002`), `DATABASE_URL`, `REDIS_URL`.

## Commands

```bash
pnpm --filter @libtrack/fine-service build
pnpm --filter @libtrack/fine-service typecheck
pnpm --filter @libtrack/fine-service test
```
