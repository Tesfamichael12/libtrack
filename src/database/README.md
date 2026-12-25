# @libtrack/database

Shared Prisma package for LibTrack's PostgreSQL database.

- `prisma/schema.prisma` — models grouped by owning component
- `prisma/migrations/` — SQL migration history
- `prisma/seed.ts` — synthetic demo seed data (no real personal data)
- `src/index.ts` — singleton `PrismaClient` export
- `Dockerfile` — one-shot migration + seed container used by `docker-compose.yml`

## Commands

```bash
pnpm --filter @libtrack/database prisma:generate
pnpm --filter @libtrack/database prisma:deploy
pnpm --filter @libtrack/database seed
```

## Demo seed accounts

All accounts are synthetic and use the password **`LibTrack@2026`**:

| Role | Email | Notes |
|---|---|---|
| `ADMIN` | `admin@libtrack.test` | Full administration / reports |
| `LIBRARIAN` | `librarian@libtrack.test` | Catalog, circulation, reports |
| `PATRON` | `patron@libtrack.test` | Has overdue loan and pending fine |
| `PATRON` | `abebe@libtrack.test` | Eligible demo patron |

Seed data includes 4 synthetic books, 7 physical copies, active/overdue/returned loans,
a pending reservation, pending and paid fines, a completed mock payment, and notifications.

In Docker Compose, the `db-migrate` service runs `prisma migrate deploy` and `seed`
before the backend services start.
