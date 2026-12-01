# @libtrack/database

Shared Prisma package for LibTrack's PostgreSQL database.

- `prisma/schema.prisma` — models grouped by owning component
- `src/index.ts` — singleton `PrismaClient` export
- `prisma/seed.ts` — synthetic seed data (populated during component work)

Commands:

```bash
pnpm --filter @libtrack/database prisma:generate
pnpm --filter @libtrack/database prisma:push
pnpm --filter @libtrack/database seed
```
