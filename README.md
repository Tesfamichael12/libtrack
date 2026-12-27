# LibTrack — Campus Library Book Borrowing System

**Team:** Group 7 Code Worriors (7 members, instructor-approved team size) · **Courses:** Software Component Design (SWEG5107) & Software Configuration Management (SCM)

LibTrack is a component-based, seven-service campus library system covering authentication and roles, patron membership, catalog and copy inventory, borrow/return/renew/reserve circulation, fines and sandbox payment, notifications, and reports.

> **Status:** Working implementation (v1.0 + SCD report/export completion). Seven backend services, synthetic database bootstrap, Stitch-designed Next.js UI, OpenAPI/AsyncAPI contracts, UML diagram, unit + contract tests, and SCD documentation are in place. SCM baselines/release records are being finalized separately.

## Architecture at a glance

```text
Next.js web app (apps/web, port 3000)
        │  REST/JSON through Next.js rewrites (API gateway/BFF)
        ▼
┌────────────────────────────────────────────────────────────────┐
│ auth-service       patron-service    catalog-service           │
│ circulation-service fine-service     notification-service      │
│ report-service                                                 │
└────────────────────────────────────────────────────────────────┘
        │ PostgreSQL + Prisma          │ Redis Streams (events)
        ▼                              ▼
     PostgreSQL 16                  Redis 7
        │
        └── Mailpit (mock email inbox for local demos)
```

- **Frontend:** Next.js (App Router) + React + TypeScript + Tailwind CSS v4; Stitch reading-room design system with fixed sidebar/top bar
- **Backend:** 7 independently packaged NestJS + TypeScript services
- **Database:** PostgreSQL 16 + Prisma (migration + synthetic seed + `db-migrate` Compose bootstrap)
- **Events:** Redis Streams (`libtrack:events`) with AsyncAPI 2.6 contract and consumer groups
- **Testing/CI:** Jest + Vitest + Node contract tests + GitHub Actions
- **Reports:** filtered overview/loans/fines + CSV, PDF and XLSX export
- **Design deliverables:** completed public Figma project [Library Management System](https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1) with wireframes, high-fidelity screens, component library and clickable prototype; exported handoff evidence in `docs/design/figma/`; `DESIGN.md`; 15 Stitch screens; `docs/design/UI_Mockups.pdf`; `docs/design/UML_Component_Diagram.png`; shared code components `BrandLogo` and `BookshelfArt`
- **Payments:** reusable `@libtrack/payment-adapter` package (`src/packages/payment-adapter`) with deterministic `MockPaymentGateway` (default) plus opt-in **Stripe test-mode** `StripePaymentGateway` behind the same `PaymentGateway` interface (`PAYMENT_PROVIDER=stripe`, `PAYMENT_SANDBOX=true`, `sk_test_...` key only; live keys refused; no real charges)
- **Packaging:** one Dockerfile per service/web + `docker-compose.yml` + Mailpit mock inbox

## Services

| Service | Port | Owner branch | Core responsibility |
|---|---:|---|---|
| `auth-service` | 3001 | `feat/<member>-auth-service` | Accounts, JWT login, RBAC, audit log |
| `patron-service` | 3002 | `feat/<member>-patron-service` | Patron membership and eligibility |
| `catalog-service` | 3003 | `feat/<member>-catalog-service` | Books, copies, search, inventory labels |
| `circulation-service` | 3004 | `feat/<member>-circulation-service` | Borrow, return, renew, reserve/hold |
| `fine-service` | 3005 | `feat/<member>-fine-service` | Fine calculation and sandbox payment adapter |
| `notification-service` | 3006 | `feat/<member>-notification-service` | Event consumer, in-app/email notifications |
| `report-service` | 3007 | `feat/<member>-report-service` | Reports, filters, CSV/PDF/XLSX export |

## Repository layout

```text
libtrack/
├── .github/workflows/ci.yml
├── docs/
│   ├── architecture.md
│   ├── requirements.md
│   ├── AI_Usage_Log.md
│   ├── contracts/                 # OpenAPI + AsyncAPI contracts
│   ├── design/                    # UI mockups + UML component diagram
│   ├── scd/                       # SCD report, Chapter 5 reuse evaluation, citations
│   └── scm/                       # SCMP, CI Register, CRs, Change Log, Audit, Final Report
├── releases/                      # Baseline records + release notes
├── src/
│   ├── apps/web/                  # Next.js application
│   ├── services/                  # 7 NestJS services
│   ├── packages/contracts/        # Shared event names, roles, ports, DTO contracts
│   ├── packages/service-kit/      # Shared guards, event helpers, audit service
│   ├── packages/payment-adapter/  # Reusable payment gateway interface, mock + Stripe test adapters
│   └── database/                  # Prisma schema, migrations, synthetic seed
├── tests/                         # cross-component integration tests
├── docker-compose.yml
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

## Quick start

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm db:generate
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
```

Full stack with Docker Compose (PostgreSQL, Redis, Mailpit, migration/seed, 7 services, web):

```bash
docker compose up --build
```

- Web: <http://localhost:3000>
- Mailpit inbox: <http://localhost:8025>
- API health examples: `http://localhost:3001/health` … `http://localhost:3007/health`

### Demo accounts (synthetic)

Password for all accounts: `LibTrack@2026`

| Role | Email | Seeded state |
|---|---|---|
| ADMIN | `admin@libtrack.test` | Full access incl. users/roles and reports |
| LIBRARIAN | `librarian@libtrack.test` | Catalog, patrons, circulation, fines, reports |
| PATRON | `patron@libtrack.test` | Overdue loan + 60.00 ETB pending fine |
| PATRON | `abebe@libtrack.test` | Eligible patron with one pending hold |

> Local `pnpm test` requires Redis running (localhost:6379) because the fine-service event-flow test publishes/consumes real Redis Streams entries on DB 15; CI starts a Redis service for this.

Local development without Docker (PostgreSQL/Redis/Mailpit running on localhost):

```bash
export DATABASE_URL='postgresql://libtrack:libtrack_dev_password@localhost:5432/libtrack?schema=public'
pnpm --filter @libtrack/database prisma:deploy
pnpm db:seed
# start services (ports 3001-3007) and web:
pnpm --filter @libtrack/auth-service start
pnpm --filter @libtrack/patron-service start
pnpm --filter @libtrack/catalog-service start
pnpm --filter @libtrack/circulation-service start
pnpm --filter @libtrack/fine-service start
pnpm --filter @libtrack/notification-service start
pnpm --filter @libtrack/report-service start
pnpm --filter @libtrack/web start
```

(The local Node services expect `JWT_SECRET`, `REDIS_URL`, `MAILPIT_SMTP_HOST=localhost`,
`MAILPIT_SMTP_PORT=1025`, and `PORT` per service; Docker Compose sets these automatically.)

## Documentation

- [Architecture](docs/architecture.md)
- [Requirements](docs/requirements.md)
- [SCD Final Report (Markdown)](docs/scd/SCD_Final_Report.md) · [PDF](docs/scd/SCD_Final_Report.pdf)
- [SCD Tool Plan](docs/scd/Tool_Plan.md) · [Figma project](https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1)
- [Chapter 5 Reuse Evaluation](docs/scd/Chapter5_Reuse_Evaluation.md)
- [Citations & AI Log](docs/scd/Citations_and_AI_Log.md) · [AI Usage Log](docs/AI_Usage_Log.md)
- [Presentation & Demo Script](docs/scd/Presentation_and_Demo_Script.md)
- [Contracts (OpenAPI + AsyncAPI)](docs/contracts/README.md)
- [Design assets & Stitch screen index](docs/design/README.md)
- [Integration & contract tests](tests/integration/README.md) · [UI smoke script](tests/e2e/ui_smoke.py)
- [SCM Plan](docs/scm/SCMP.md) · [Branch Strategy](docs/scm/Branch_Strategy.md) · [Commit Attribution Map](docs/scm/Commit_Attribution_Map.md) · [CI Register](docs/scm/CI_Register.md) *(SCM finalization in progress)*

## Synthetic data policy

All seeded names, emails, member records, book titles, and transaction data are synthetic. No real personal data or real payment credentials are used. Payment integration defaults to the deterministic `MockPaymentGateway`; an opt-in `StripePaymentGateway` runs in **Stripe test mode only** (requires `PAYMENT_SANDBOX=true` and `sk_test_...`; live keys are refused, so no real money can move). Mailpit captures mock emails and sends no real mail.
