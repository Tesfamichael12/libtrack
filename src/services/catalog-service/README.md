# catalog-service

**Component:** Catalog service · **Port:** 3003 · **Owner:** M3 (Build & Release Engineer)

## Responsibility

Books, physical copies, inventory search, and copy labels

## Ownership

- **Tables (Prisma):** Book, BookCopy
- **Planned endpoints:** GET/POST /api/books, GET/PATCH /api/books/:id, GET/POST /api/book-copies, GET /api/catalog/search, GET /api/book-copies/:id/label
- **Events:** Consumes none; CR-001 adds QR/barcode label lookup

## Current scaffold

This service currently exposes `GET /health` returning `{ status: "ok", service: "catalog-service", timestamp }`.
Domain modules, controllers, DTOs, Prisma repositories, Redis event handlers, tests, and contract files are added on the owning member's component branch.

## Commands

```bash
pnpm --filter @libtrack/catalog-service build
pnpm --filter @libtrack/catalog-service start:dev
pnpm --filter @libtrack/catalog-service test
```
