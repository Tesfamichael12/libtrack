# LibTrack — Campus Library Book Borrowing System

**Team:** Group 8 · **Courses:** Software Component Design (SWEG5107) & Software Configuration Management (SCM)

LibTrack is a component-based, seven-service campus library system covering authentication and roles, patron membership, catalog and copy inventory, borrow/return/renew/reserve circulation, fines and sandbox payment, notifications, and reports.

> **Status:** Architecture scaffold. Member branches and component implementation follow the agreed sequential workflow.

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

- **Frontend:** Next.js (App Router) + React + TypeScript + Tailwind CSS
- **Backend:** 7 independently packaged NestJS + TypeScript services
- **Database:** PostgreSQL 16 + Prisma
- **Events:** Redis Streams
- **Testing/CI:** Jest + Vitest + GitHub Actions
- **Packaging:** one Dockerfile per service + `docker-compose.yml`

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
pnpm install
pnpm db:generate
pnpm build
pnpm test
```

Full stack (after component Dockerfiles are completed):

```bash
docker compose up --build
```

- Web: <http://localhost:3000>
- Mailpit inbox: <http://localhost:8025>
- API health examples: `http://localhost:3001/health` … `http://localhost:3007/health`

## Documentation

- [Architecture](docs/architecture.md)
- [Requirements](docs/requirements.md)
- [SCM Plan](docs/scm/SCMP.md) *(draft placeholder)*
- [Branch Strategy](docs/scm/Branch_Strategy.md)
- [Commit Attribution Map](docs/scm/Commit_Attribution_Map.md)
- [CI Register](docs/scm/CI_Register.md) *(draft placeholder)*
- [SCD Report](docs/scd/SCD_Final_Report.md) *(draft placeholder)*
- [AI Usage Log](docs/AI_Usage_Log.md)

## Synthetic data policy

All seeded names, emails, member records, book titles, and transaction data are synthetic. No real personal data or real payment credentials are used. Payment integration is a local sandbox/mock adapter only.
