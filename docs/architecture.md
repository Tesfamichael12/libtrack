# LibTrack Architecture

**Project:** LibTrack — Campus Library Book Borrowing System  
**Team:** Group 7 Code Worriors (7 members, instructor-approved team size)  
**Courses:** Software Component Design (SWEG5107) + Software Configuration Management (SCM)

This document is the architecture baseline for both courses. It follows the SCD assignment Sections 3–6 and the concepts in SCD Chapter 5 (web services, REST/OpenAPI, microservices, API gateway, synchronous vs asynchronous communication, and Docker packaging).

---

## 1. Architectural goals

1. Satisfy the SCM mini-project scope:
   - login/authentication page and role-based access
   - dashboard/module list page
   - core functional action: borrow, return, renew, reserve
   - PostgreSQL database with synthetic seed data
2. Satisfy SCD component requirements:
   - at least 5 components (LibTrack uses 7)
   - clear responsibility, provided interfaces, and required interfaces per component
   - OpenAPI for REST endpoints and AsyncAPI for event contracts
   - reused existing components/libraries/services with justified selection
   - explicit composition style and integration pattern
   - one Docker image per deployable component plus `docker-compose.yml`
   - unit tests per component and integration/contract tests between components
3. Keep one owner per component so 7 members have clear branch and documentation ownership.

---

## 2. System context

```text
┌─────────────────────────────────────────────────────────────────────┐
│                        Next.js Web App (port 3000)                   │
│  Login/RBAC · Dashboard · Catalog · Patrons · Circulation · Fines   │
│  Notifications · Reports                                             │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ REST/JSON via Next.js rewrites (BFF/API gateway)
        ┌───────────────────────┼─────────────────────────────────────┐
        ▼                       ▼                                     ▼
┌───────────────┐      ┌──────────────────┐                  ┌──────────────────┐
│ auth-service  │      │ patron-service   │                  │ catalog-service  │
│ 3001          │◄─────│ 3002             │                  │ 3003             │
└───────┬───────┘      └────────┬─────────┘                  └────────┬─────────┘
        │                       │                                     │
        │              ┌────────▼─────────┐                  ┌────────▼─────────┐
        │              │ circulation-svc  │                  │ fine-service     │
        │              │ 3004             │◄────────────────►│ 3005             │
        │              └────────┬─────────┘                  └────────┬─────────┘
        │                       │                                     │
        │                       │       events (Redis Streams)        │
        │                       └───────────────┬─────────────────────┘
        │                                       ▼
        │                     ┌────────────────────────────────────┐
        │                     │ notification-service (3006)        │
        │                     │ report-service (3007)              │
        │                     └────────────────────────────────────┘
        ▼
┌──────────────────────────────┐       ┌─────────────────────────────┐
│ PostgreSQL 16 + Prisma       │       │ Redis 7 Streams             │
│ one DB, service-owned tables │       │ async events + consumers    │
└──────────────────────────────┘       └─────────────────────────────┘
        │
        ▼
┌──────────────────────────────┐
│ Mailpit (mock SMTP inbox)    │
└──────────────────────────────┘
```

### Interface notation (provided / required)

| Component | Provided interface (lollipop) | Required interface (socket) |
|---|---|---|
| **C1 auth-service** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/verify`, `GET /api/auth/me`, `GET /api/users`, `GET /api/users/:id`, `GET /api/users/:id/summary`, `PATCH /api/users/:id/role` + Better Auth handler at `/api/better-auth/*` | PostgreSQL (`users`, `accounts`, `sessions`, `verifications`, `audit_logs`) |
| **C2 patron-service** | `GET/POST /api/patrons`, `GET/PATCH /api/patrons/:id`, `GET /api/patrons/me`, `GET /api/patrons/:id/eligibility`; internal count endpoints owned by C4/C5 | C1 auth/JWT verification and auth user-summary REST, C4 circulation active-loan count REST, C5 fine pending-count REST, PostgreSQL (`patrons` only) |
| **C3 catalog-service** | `GET/POST /api/books`, `GET/PATCH /api/books/:id`, `GET/POST /api/book-copies`, `GET /api/book-copies/:id`, `PATCH /api/book-copies/:id`, `GET /api/catalog/search` (copy labels are CR-001) | C1 auth/RBAC, PostgreSQL (`books`, `book_copies`) |
| **C4 circulation-service** | `GET/POST /api/loans`, `GET /api/loans/:id`, `POST /api/loans/:id/return`, `POST /api/loans/:id/renew`, internal `GET /api/loans/patron/:patronId/active-count`, `GET/POST /api/reservations`, `PATCH /api/reservations/:id/ready`, `PATCH /api/reservations/:id/cancel` | C1 auth, C2 patron eligibility/contact REST, C3 copy availability/status REST (atomic expectedStatus claim), PostgreSQL (`loans`, `reservations`), Redis event publisher |
| **C5 fine-service** | `GET /api/fines`, `GET /api/fines/me`, `POST /api/fines/assess`, `POST /api/fines/:id/waive`, `POST /api/payments/initiate`, `GET /api/payments/:reference`, `POST /api/payments/:reference/confirm`, internal `GET /api/fines/patron/:patronId/pending-count` | C1 auth, C2 patron REST (contact/ownership), loan events via Redis (`loan.returned`, `loan.overdue`), PostgreSQL (`fines`, `payments`), reusable `@libtrack/payment-adapter` (mock default / opt-in Stripe test mode), Redis event publisher |
| **C6 notification-service** | Redis Streams consumer group (`notification-service`) + `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/:id/read` | Redis Streams, C2 patron REST (`/api/patrons/me` for authenticated ownership), PostgreSQL (`notifications` only), Mailpit SMTP (mock email) |
| **C7 report-service** | `GET /api/reports/overview`, `GET /api/reports/loans`, `GET /api/reports/fines`, `GET /api/reports/export` (CSV/PDF/XLSX) | C1 JWT/RBAC, PostgreSQL report-owned read-model views only (`report_overview`, `report_loans`, `report_fines`) |

> The Next.js web app acts as the composition UI and BFF/API gateway using `next.config.mjs` rewrites. An infrastructure API gateway (e.g. Nginx) may be added later without changing the 7 business components.

---

## 3. Component responsibilities and ownership

| # | Component | Port | Member | Main bounded context | Tables owned (Prisma) |
|---|---|---:|---|---|---|
| C1 | `auth-service` | 3001 | Tesfamichael | Authentication, JWT, RBAC, audit log | `User`, `AuditLog` |
| C2 | `patron-service` | 3002 | Seid | Patron membership and eligibility | `Patron` |
| C3 | `catalog-service` | 3003 | Yabets | Books, copies, inventory, labels/barcodes | `Book`, `BookCopy` |
| C4 | `circulation-service` | 3004 | Selamawit | Borrow, return, renew, reserve/hold, overdue | `Loan`, `Reservation` |
| C5 | `fine-service` | 3005 | Yonas | Fine calculation and sandbox payment adapter | `Fine`, `Payment` |
| C6 | `notification-service` | 3006 | Thressa | Event-driven reminders and in-app/email notifications | `Notification` |
| C7 | `report-service` | 3007 | Wendemagegn | Filtered reports and CSV/PDF/XLSX export | read-only / report views |

Each component owns its code, unit tests, OpenAPI/AsyncAPI contract fragments, and Dockerfile. Shared types live in `src/packages/contracts`, and database access uses the shared Prisma package `src/database`.

---

## 4. Roles and permissions

| Role | Typical actions |
|---|---|
| `PATRON` | Login, view own profile, search catalog, place reservations, view own loans/fines/notifications |
| `LIBRARIAN` | Manage catalog/copies, issue/return/renew/reserve loans, view patron eligibility, view reports |
| `ADMIN` | Manage users and roles, configure policies, view audit log and all reports |

Authentication is JWT-based (`Authorization: Bearer <token>`). Every service validates the token using the shared `JWT_SECRET` and checks roles for protected operations.

---

## 5. Synchronous and asynchronous communication

### Synchronous REST (OpenAPI)

- All request/response APIs are JSON over HTTP, described in `docs/contracts/openapi-*.yaml`.
- Service-to-service synchronous calls use internal Docker hostnames and explicit timeout/retry handling.
- The web app calls `/api/*`; Next.js rewrites route each prefix to the owning service.

| Public path prefix | Target service |
|---|---|
| `/api/auth/*`, `/api/users/*` | `auth-service:3001` |
| `/api/patrons/*` | `patron-service:3002` |
| `/api/books/*`, `/api/book-copies/*`, `/api/catalog/*` | `catalog-service:3003` |
| `/api/loans/*`, `/api/reservations/*` | `circulation-service:3004` |
| `/api/fines/*`, `/api/payments/*` | `fine-service:3005` |
| `/api/notifications/*` | `notification-service:3006` |
| `/api/reports/*` | `report-service:3007` |

### Asynchronous events (Redis Streams + AsyncAPI)

Event contract: [`docs/contracts/asyncapi-events.yaml`](contracts/asyncapi-events.yaml) (AsyncAPI 2.6). All events flow through the Redis Stream `libtrack:events`; stream entries carry `event` and `payload` (JSON envelope `{ id, type, source, timestamp, data }`). Current producers/consumers:

| Event | Producer | Consumers | Purpose |
|---|---|---|---|
| `patron.registered` | patron-service | notification-service | Welcome notification |
| `loan.created` | circulation-service | notification-service | Due-date notice |
| `loan.due_soon` | circulation-service scheduler (reserved CR-003) | notification-service | Due-soon reminder |
| `loan.overdue` | circulation-service scheduler (reserved CR-003) | notification-service, fine-service | Overdue notice + fine assessment |
| `loan.returned` | circulation-service | notification-service, fine-service | Return confirmation + overdue fine assessment |
| `fine.assessed` | fine-service | notification-service | Fine notification |
| `fine.paid` | fine-service | notification-service | Payment receipt notification |
| `reservation.ready` | circulation-service | notification-service | Hold pickup notice |

Consumer groups: `notification-service` (all templates) and `fine-service` (`loan.returned`, `loan.overdue`). Handlers are idempotent/retry-safe; malformed payloads are skipped and messages are ACKed after processing. Event recipient fields (`patronId`, `patronUserId`, `patronEmail`, `patronName`) are carried in payloads; notification-service never reads the patron table. `report-service` reads only report-owned PostgreSQL read-model views (`report_overview`, `report_loans`, `report_fines`) created in migration `20261228000000_report_read_models`; it never queries another service's operational tables directly.

---

## 6. Composition and integration style (SCD Section 5)

- **Composition style:** **Hybrid — hierarchical for synchronous user requests + event-driven for side effects.**
  - The Next.js UI composes the business components hierarchically through the BFF/API gateway for queries and commands that need an immediate response.
  - Service-to-service reads also use published REST interfaces (patron eligibility calls auth/circulation/fine endpoints; circulation calls patron/catalog; fine calls patron), never another service's tables.
  - State changes in circulation and fines publish events; notification and fine assessment react asynchronously.
- **Integration pattern:** **Mediated and loose coupling.**
  - REST calls are mediated through the Next.js BFF/API gateway and governed by OpenAPI contracts.
  - Asynchronous events flow through Redis Streams with AsyncAPI contract and consumer groups; `circulation-service` and `fine-service` do not compile-time depend on `notification-service`.
- **Why not a monolith?** The SCD Chapter 5 notes that microservices fit multi-owner systems with independent deployment; LibTrack has 7 owners, independent Docker images, and clear bounded contexts. The trade-off is operational complexity, mitigated by Docker Compose, OpenAPI/AsyncAPI contracts, health endpoints, and CI.
- **Why not naive microservices?** The plan avoids chatty synchronous chains by using events for notifications, reminders, fine assessment, and reporting; reports read report-owned PostgreSQL read-model views for consistent snapshots.

---

## 7. Reuse evaluation (SCD Chapter 5 / selection criteria)

LibTrack reuses existing components, libraries, and services instead of rebuilding them. Evaluation is tied to the actual SCD Chapter 5 concepts: reusable components with stable interfaces; web-service characteristics (platform independence, interoperability, loose coupling, self-describing OpenAPI contracts); microservice characteristics (single responsibility, independent deployability, decentralized data ownership, lightweight REST/event communication, failure isolation); and the Chapter 5 trade-offs/challenges (complexity, data consistency, latency, security, deployment overhead, debugging).

| Reused item | Type | Purpose in LibTrack | Selection rationale |
|---|---|---|---|
| NestJS | Framework/library | Service structure, DI, validation, testing | Reusable modules/controllers/providers with stable interfaces; single-responsibility components; independently deployable Docker services; OpenAPI self-describing contracts; permissive MIT license |
| Next.js + React | Framework/library | Web UI, App Router, SSR/CSR, rewrites | Strong TypeScript support, component model, routing, Docker deployability, large community |
| Prisma | ORM | PostgreSQL schema, migrations, typed client, synthetic seed | Type-safe data access, migration workflow, good NestJS integration |
| PostgreSQL 16 | Database service | Persistent data | Reliable relational DB; transactions; constraints; assignment-suggested |
| Redis 7 Streams | Message service | Async event transport | Lightweight sync/async communication choice from Chapter 5; consumer groups and AsyncAPI contract loosen coupling between producers and consumers (notifications, fine assessment); Docker-friendly |
| Mailpit | Reused service | Mock email inbox for sandbox demo | Zero real email risk; SMTP listener + UI; ideal for testing/demo |
| `qrcode` (npm) | Library | Book copy QR/barcode labels (planned CR-001) | Simple tested QR generation; small dependency |
| Internal `pdf.util.ts` + `xlsx.util.ts` | Local modules | PDF and XLSX report export in `report-service` | Implemented without extra runtime dependencies: deterministic PDF 1.4 layout and OOXML SpreadsheetML zip generation; validated with `pdftoppm`, `file`, and LibreOffice; avoids heavy native/server dependencies |
| Better Auth + `@thallesp/nestjs-better-auth` | Auth library + NestJS integration | Credential storage, email/password sign-up/sign-in, sessions, account management | Framework-agnostic TypeScript auth library with Prisma adapter, maintained session/account model, active plugin ecosystem, and NestJS module; reduces custom credential-security code |
| `@nestjs/jwt` | Library | Signed stateless bearer tokens for service-to-service RBAC | First-party NestJS JWT module; integrates with guards and `JWT_SECRET` configuration |
| Docker / Docker Compose | Tooling | Independent packaging and orchestration | Meets SCD independent deployment requirement and supports reproducible demo |
| Figma + Google Stitch | Design tools | Completed public Figma design/prototype (wireframes, hi-fi screens, component library, prototype flow) and AI-assisted Stitch screen set/design tokens | Figma is a Section 3 listed tool and the authoritative design/prototype source; exported evidence is in `docs/design/figma/`. Logo and shelf direction are implemented as code-only shared components `BrandLogo.tsx` and `BookshelfArt.tsx` across landing/login/register. |
| `@libtrack/payment-adapter` package (mock + opt-in Stripe test mode) | Reusable workspace adapter package | Provider-neutral `PaymentGateway` interface, `MockPaymentGateway` default and `StripePaymentGateway` used by `/api/payments/*` when `PAYMENT_PROVIDER=stripe` | Separates provider concerns from fine business logic; `StripePaymentGateway` enforces `PAYMENT_SANDBOX=true` and `sk_test_...` keys (live keys refused), uses Stripe test PaymentIntents/test payment method; mock remains default (no real charges). |

Detailed Chapter 5 reuse narrative, alternatives considered, trade-offs, and implementation evidence are maintained in [`docs/scd/Chapter5_Reuse_Evaluation.md`](scd/Chapter5_Reuse_Evaluation.md).

---

## 8. Technology stack decisions

| Layer | Choice |
|---|---|
| Monorepo | pnpm workspaces + Turborepo |
| Web | Next.js (App Router), React, TypeScript, Tailwind CSS |
| Services | NestJS + TypeScript (7 services) |
| Auth engine | Better Auth + `@thallesp/nestjs-better-auth` + NestJS JWT/RBAC |
| Database | PostgreSQL 16 + Prisma |
| Events | Redis Streams (`ioredis`) |
| Testing | Jest (NestJS services), Vitest + Testing Library (web), integration tests |
| CI/CD | GitHub Actions |
| Packaging | Dockerfile per service + root `docker-compose.yml` |
| Mock email | Mailpit |
| Payment adapter | Reusable `@libtrack/payment-adapter` workspace package (mock default + opt-in Stripe test mode) consumed by `fine-service` |

### HTTP ports

`web:3000`, `auth:3001`, `patron:3002`, `catalog:3003`, `circulation:3004`, `fine:3005`, `notification:3006`, `report:3007`, `postgres:5432`, `redis:6379`, `mailpit:1025/8025`.

---

## 9. Data model outline (Prisma)

All services share one PostgreSQL database in this academic deployment, but each service has clear table ownership and repository boundaries:

- `auth-service`: `User`, `Account`, `Session`, `Verification`, `AuditLog`
- `patron-service`: `Patron` only; eligibility calls auth/circulation/fine REST interfaces
- `catalog-service`: `Book`, `BookCopy`
- `circulation-service`: `Loan`, `Reservation` only; calls patron/catalog REST interfaces
- `fine-service`: `Fine`, `Payment` only; calls patron REST interface and the payment-adapter package
- `notification-service`: `Notification` only; patron ownership calls C2 REST and event recipients come from event payloads
- `report-service`: report read-model views `report_overview`, `report_loans`, `report_fines` (no operational table queries)

> **Boundary note:** there are no cross-service operational table reads. Every service owns its
> tables; synchronous reads use published REST interfaces (for example `patron-service` →
> auth/circulation/fine, `circulation-service` → patron/catalog, `fine-service` → patron), and
> `report-service` reads only report-owned read-model views. The reusable
> `@libtrack/payment-adapter` package owns the provider-neutral `PaymentGateway` interface,
> `MockPaymentGateway` (default) and opt-in `StripePaymentGateway` (test mode only, live keys
> refused); `fine-service` injects it without changing the public API. PostgreSQL remains one
> physical database in this academic deployment for reproducible packaging; a production split
> can move each schema/table set to its own database without changing the REST/event contracts.

Synthetic seed data covers users of all roles, patrons, books/copies, active/overdue loans, fines/payments, and notifications.

---

## 10. Deployment, CI, and SCM alignment

- Each service and web app has its own `Dockerfile`; root `docker-compose.yml` starts the whole system with PostgreSQL, Redis, and Mailpit.
- GitHub Actions runs install, Prisma generate, typecheck, tests, and build on pushes/PRs.
- Branch promotion: `feat/<member>-<component>/<subtask>` → `feat/<member>-<component>` → `pre-staging` → `staging` → `main`.
- Tags from `main`: `BL1` (after initial docs/scaffold), `v1.0.0` (working core), `v1.1.0` (after CRs), `BL2` (baseline 2).
- SCM artifacts live under `docs/scm` and `releases`.

---

## 11. Change Request impact map

| CR | Summary | Primary components | Other artifacts |
|---|---|---|---|
| CR-001 | QR/barcode labels for book copies + scan lookup | `catalog-service` | `docs/contracts/openapi-catalog.yaml`, web catalog page, tests |
| CR-002 | Advanced report filters + PDF/XLSX export | `report-service` | `docs/contracts/openapi-report.yaml`, web reports page, tests |
| CR-003 | Configurable renewal grace period + automated due-soon/overdue reminders | `circulation-service`, `fine-service`, `notification-service` | AsyncAPI events, scheduler, tests |
