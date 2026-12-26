# circulation-service (C4)

**Component:** Borrow / Return / Renew / Reserve Workflow Service · **Port:** 3004 · **Owner:** Selamawit (`selamawittefera`)

NestJS + TypeScript + Prisma service implementing LibTrack's core library circulation workflow.

## Responsibilities

- Borrow an available copy for an eligible patron
  - Calls `patron-service` `GET /api/patrons/:id/eligibility`
  - Calls `catalog-service` `GET /api/book-copies/:id` and atomic claim `PATCH /api/book-copies/:id` with `expectedStatus: AVAILABLE` (compare-and-set; concurrent claim loser gets 409)
  - Creates `Loan`, audits, publishes `loan.created`
  - Compensates by deleting the loan if the atomic catalog claim fails
- Return a loan
  - Atomic status transition (`updateMany` where status != RETURNED) rejects concurrent duplicate returns with 409
  - Restores copy status to `AVAILABLE`
  - Computes overdue days; publishes `loan.returned` (including overdue days/contact)
- Renew an active loan atomically (optimistic check on `renewalCount` + `dueAt`; max renewals configurable; overdue loans rejected)
- Reserve/hold a book with queue position
  - PATRON reserves for self via `patron-service /api/patrons/me`; staff may specify `patronId`
- Mark reservation `READY` (3-day pickup window) or `CANCELLED`
- List/get loans and reservations; health endpoint

## Endpoints

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |
| GET | `/api/loans` | LIBRARIAN, ADMIN |
| POST | `/api/loans` | LIBRARIAN, ADMIN |
| GET | `/api/loans/patron/:patronId/active-count` | LIBRARIAN, ADMIN |
| GET | `/api/loans/:id` | LIBRARIAN, ADMIN |
| POST | `/api/loans/:id/return` | LIBRARIAN, ADMIN |
| POST | `/api/loans/:id/renew` | LIBRARIAN, ADMIN |
| GET | `/api/reservations` | LIBRARIAN, ADMIN |
| POST | `/api/reservations` | PATRON, LIBRARIAN, ADMIN |
| PATCH | `/api/reservations/:id/ready` | LIBRARIAN, ADMIN |
| PATCH | `/api/reservations/:id/cancel` | LIBRARIAN, ADMIN |

Contract: [`docs/contracts/openapi-circulation.yaml`](../../../docs/contracts/openapi-circulation.yaml)

## Events published (Redis Stream `libtrack:events`)

| Event | Data |
|---|---|
| `loan.created` | loanId, copyId, patronId, dueAt, patronEmail, patronName, patronUserId, copyBarcode |
| `loan.returned` | loanId, copyId, patronId, dueAt, returnedAt, overdueDays, patronEmail, patronName, patronUserId |
| `reservation.ready` | reservationId, bookId, patronId, expiresAt, patronEmail, patronName, patronUserId |

## Environment variables

`PATRON_SERVICE_URL` (default `http://localhost:3002`), `CATALOG_SERVICE_URL` (default `http://localhost:3003`), `DEFAULT_LOAN_DAYS` (`14`), `MAX_LOAN_DAYS` (`60`), `MAX_RENEWALS` (`2`), `REDIS_URL`.

## Commands

```bash
pnpm --filter @libtrack/circulation-service build
pnpm --filter @libtrack/circulation-service typecheck
pnpm --filter @libtrack/circulation-service test
```
