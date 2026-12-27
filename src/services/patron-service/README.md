# patron-service (C2)

**Component:** Patron Membership & Eligibility Service · **Port:** 3002 · **Owner:** Seid (`seid19hulle`)

NestJS + TypeScript + Prisma service for LibTrack patron profiles and borrowing eligibility.

## Responsibilities

- Create patron membership records linked to auth-service `User` accounts
- Generate unique membership numbers (`LT-<year>-<hex>`)
- Lazily provision a patron profile for any signed-in user via `GET /api/patrons/me`
- List/search/filter patrons for library staff
- Update patron profile, status (`ACTIVE` / `SUSPENDED` / `EXPIRED`), and expiry date
- Compute borrowing eligibility (`eligible`, reasons, active loans, pending fines, max active loans)
- Emit `patron.registered` to Redis Streams
- Write audit events (`patron.created`, `patron.updated`)

## Endpoints

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |
| GET | `/api/patrons/me` | PATRON, LIBRARIAN, ADMIN |
| GET | `/api/patrons` | LIBRARIAN, ADMIN |
| POST | `/api/patrons` | LIBRARIAN, ADMIN |
| GET | `/api/patrons/:id` | LIBRARIAN, ADMIN |
| PATCH | `/api/patrons/:id` | LIBRARIAN, ADMIN |
| GET | `/api/patrons/:id/eligibility` | LIBRARIAN, ADMIN |

Contract: [`docs/contracts/openapi-patron.yaml`](../../../docs/contracts/openapi-patron.yaml)

## Eligibility rules

A patron is eligible when:

- status is `ACTIVE`
- membership is not expired
- active loans (`CHECKED_OUT` / `RENEWED` / `OVERDUE`) are below `MAX_ACTIVE_LOANS` (default `3`)
- there are no `PENDING` fines

## Events

Published to Redis Stream `libtrack:events`:

- `patron.registered` — `{ patronId, userId, membershipNumber, fullName, email }`

## Data ownership

- `Patron` table (linked 1:1 to `User`)
- Read-only aggregate counts from `Loan` and `Fine` for eligibility checks

## Commands

```bash
pnpm --filter @libtrack/patron-service build
pnpm --filter @libtrack/patron-service typecheck
pnpm --filter @libtrack/patron-service test
```
