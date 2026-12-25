# catalog-service (C3)

**Component:** Library Catalog & Copy Inventory Service · **Port:** 3003 · **Owner:** Yabets (`yab3ts`)

NestJS + TypeScript + Prisma service for LibTrack books, physical copies, search, and copy availability states.

## Responsibilities

- Create/update books (`Book`) and manage physical copies (`BookCopy`)
- Search/filter catalog by title, author, ISBN, category, availability
- Return copy counts (`totalCopies`, `availableCopies`) with book records
- Provide copy lookup/status updates used by `circulation-service`
- Auto-generate unique copy barcodes when not supplied
- Audit book/copy creation and updates
- Health endpoint `/health`

> CR-001 (post-v1.0) will add QR/barcode labels and scan lookup. This v1.0 component intentionally keeps only core catalog/inventory features.

## Endpoints

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |
| GET | `/api/books` | PATRON, LIBRARIAN, ADMIN |
| POST | `/api/books` | LIBRARIAN, ADMIN |
| GET | `/api/books/:id` | PATRON, LIBRARIAN, ADMIN |
| PATCH | `/api/books/:id` | LIBRARIAN, ADMIN |
| GET | `/api/books/:id/copies` | PATRON, LIBRARIAN, ADMIN |
| POST | `/api/books/:id/copies` | LIBRARIAN, ADMIN |
| GET | `/api/book-copies/:id` | PATRON, LIBRARIAN, ADMIN |
| PATCH | `/api/book-copies/:id` | LIBRARIAN, ADMIN |
| GET | `/api/catalog/search` | PATRON, LIBRARIAN, ADMIN |

Contract: [`docs/contracts/openapi-catalog.yaml`](../../../docs/contracts/openapi-catalog.yaml)

## Data ownership

- `Book`, `BookCopy` tables via `@libtrack/database`
- Copy status states: `AVAILABLE`, `CHECKED_OUT`, `RESERVED`, `LOST`, `DAMAGED`

## Commands

```bash
pnpm --filter @libtrack/catalog-service build
pnpm --filter @libtrack/catalog-service typecheck
pnpm --filter @libtrack/catalog-service test
```
