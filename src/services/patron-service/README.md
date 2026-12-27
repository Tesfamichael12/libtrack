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

- `Patron` table only (linked 1:1 to `User`; no cross-service table reads)
- Eligibility reads via published REST interfaces:
  - `GET /api/users/:id/summary` (auth-service, LIBRARIAN/ADMIN)
  - `GET /api/loans/patron/:patronId/active-count` (circulation-service, LIBRARIAN/ADMIN)
  - `GET /api/fines/patron/:patronId/pending-count` (fine-service, LIBRARIAN/ADMIN)
- `AUTH_SERVICE_URL` (default `http://localhost:3001`), `CIRCULATION_SERVICE_URL` (`http://localhost:3004`), `FINE_SERVICE_URL` (`http://localhost:3005`); the caller's bearer token is forwarded.

## Commands

```bash
pnpm --filter @libtrack/patron-service build
pnpm --filter @libtrack/patron-service typecheck
pnpm --filter @libtrack/patron-service test
```
