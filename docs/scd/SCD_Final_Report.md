# LibTrack — Software Component Design Final Report

**Project:** LibTrack — Campus Library Book Borrowing System  
**Team:** Group 7 Code Worriors — 7 members (instructor-approved team size)  
**Course:** Software Component Design (SWEG5107), 5th Year Software Engineering  
**Institution:** Addis Ababa Science and Technology University, Department of Software Engineering  
**Date:** December 2026  
**Deadline status:** Instructor-approved deadline extension confirmed.

---

## Abstract

LibTrack is a component-based campus library system that digitizes the complete borrowing
lifecycle: authentication and role management, patron membership and eligibility, catalog and
physical copy inventory, circulation and holds, deterministic overdue fines with a sandbox
payment adapter, event-driven notifications, and filtered reports with CSV/PDF/XLSX export.
The system composes seven independently deployable NestJS services behind a Next.js web/BFF
layer, uses PostgreSQL 16 through Prisma, and exchanges domain events over Redis Streams with
an AsyncAPI contract. This report covers the project scope, tool plan, component design,
reusable common features, compliance with Section 5 of the assignment, packaging, testing,
and citations. The UI was designed in Figma with Google Stitch as an additional AI-assisted
design tool using a custom reading-room design system, and implemented in Next.js with
role-aware pages for patrons, librarians, and administrators.

---

## 1. Project overview and scope

### 1.1 Problem and goals

Campus library operations typically span disconnected spreadsheets, paper slips, and manual
due-date tracking. LibTrack replaces those with one coherent workflow while demonstrating
component-based design: clear responsibilities, explicit provided and required interfaces,
standard contracts, reuse of proven libraries, independent packaging, and automated tests.

**Core goals**

1. Authenticate users and enforce role-based access for `PATRON`, `LIBRARIAN`, and `ADMIN`.
2. Maintain a searchable catalog of titles and physical copies with copy-level availability.
3. Register patrons and evaluate borrowing eligibility from status, expiry, active loans, and fines.
4. Issue, return, renew, and reserve copies with due-date and overdue tracking.
5. Assess deterministic overdue fines and settle them through a **sandbox-only** payment adapter.
6. Publish domain events and turn them into in-app notifications and mock emails.
7. Provide role-restricted operational reports with filters and CSV, PDF, and XLSX export.
8. Use synthetic data only — no real personal, payment, or email data.

### 1.2 Scope of the delivered system

| Area | Delivered |
|---|---|
| Web UI | Next.js App Router + React + TypeScript + Tailwind CSS v4; Stitch design system; 11 routes / 15 designed screen states |
| Business services | 7 NestJS services: auth, patron, catalog, circulation, fine/payment, notification, report |
| Data | PostgreSQL 16, shared Prisma schema with service-owned tables, migration + synthetic seed |
| Events | Redis 7 Streams (`libtrack:events`), AsyncAPI 2.6 contract, consumer groups for notifications and fine assessment |
| Packaging | One Dockerfile per service/web image + root `docker-compose.yml` with PostgreSQL, Redis, Mailpit, `db-migrate` |
| Design outputs | Google Stitch project with 15 screens + shared design system; `docs/design/UI_Mockups.pdf`; `DESIGN.md` |
| Testing | Jest unit tests for services, Vitest/Testing Library for web, Node contract tests, Playwright smoke verification |

**Out of scope / synthetic-only boundaries:** real payments (sandbox only: deterministic mock by
default plus an opt-in Stripe test-mode adapter that refuses live keys and never moves real money),
real outbound email (Mailpit captures SMTP), production identity federation, and real personal data. QR/barcode
labels (CR-001) and the scheduled grace-period/reminder producer (CR-003) are intentionally
left for the change-request phase.

### 1.3 Roles

| Role | Capabilities |
|---|---|
| `PATRON` | Sign in/register, view membership, search catalog, reserve a book, view own fines and sandbox-pay them, read own notifications |
| `LIBRARIAN` | All catalog/patron/circulation actions, assess/waive fines, view reports and exports |
| `ADMIN` | Everything a librarian can do plus user administration (roles and active access), self-protection rules, audit visibility through stored audit logs |

### 1.4 Synthetic demo data

The seed script creates four accounts (`admin@libtrack.test`, `librarian@libtrack.test`,
`patron@libtrack.test`, `abebe@libtrack.test`; password `LibTrack@2026`), two patron profiles,
four titles, seven physical copies, active/overdue/returned loans, one pending hold, one pending
and one paid fine, a successful mock payment, and notifications. The seeded overdue fine is
6 days × 10.00 ETB/day = **60.00 ETB**; the paid fine is **20.00 ETB** (reference
`PAY-DEMO-PAID-001`). The patron active-loan limit is **3**.

---

## 2. Tool plan and outputs

The assignment requires at least two tools from Section 3. LibTrack selected **GitHub** for
repositories/CI and **Figma** for front-end design. **Google Stitch** was used as an additional
AI-assisted design tool for the custom design system and full screen set; Playwright and
Docker/pnpm support UI verification and reproducible delivery.

**Figma project (complete, public view link):** [Library Management System — interactive design file](https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1) — contains wireframes, high-fidelity role screens, component library/UI kit and clickable prototype; sharing is set to anyone with the link can view. Export/screenshot evidence is stored in `docs/design/figma/`.

| Tool | Area | Why chosen | Outputs in this repository |
|---|---|---|---|
| **GitHub** | Repositories, collaboration, CI | Single remote for the team; branch-per-feature and PR review workflow; Actions run typecheck, unit tests, cross-component event test, contract tests, and build on every push; README documents setup and demo | `github.com/Tesfamichael12/libtrack`; feature/component branches; merged PRs; `.github/workflows/ci.yml`; README; commit history per component owner |
| **Figma** | Front-end design | Listed design tool; completed team design source/prototype for wireframes, hi-fi screens, component library and brand direction | **Complete public Figma file** (link above) with wireframes, high-fidelity screens, reusable component library and clickable prototype flow; exported evidence in `docs/design/figma/` (11 wireframes, component-library sheet, prototype flow map, access notes); logo/shelf direction implemented as code-only shared components `BrandLogo.tsx` and `BookshelfArt.tsx` reused on landing/login/register |
| **Google Stitch** | Additional design tool (supporting) | Generated a bespoke design system and 15 complete high-fidelity screen states from the team's brief; used alongside Figma for screen generation/export | Stitch project `6467981195359269486` (**LibTrack — Campus Library**); design system `assets/df9106b0614841568d8341bec4672070`; **15 high-fidelity screens**; exported `docs/design/UI_Mockups.pdf`; `DESIGN.md` |
| **Playwright + Chrome** | UI verification | Executable browser smoke test: role login, navigation, sticky shell under scroll, catalog filtering, eligibility, report downloads, patron routes, screenshots | `tests/e2e/ui_smoke.py`; screenshots in `docs/design/screenshots/`; executed during finalization against the live stack |
| **GitHub Actions** | CI | Quality gate for every delivery branch; runs install, Prisma generate, typecheck, service + web tests (with Redis service for event-flow test), contract tests, and build | `.github/workflows/ci.yml` |
| **Docker / Docker Compose** | Packaging | Required independent packaging; reproducible local stack with PostgreSQL, Redis, Mailpit, 7 services and web | Nine Dockerfiles + `docker-compose.yml` + `.dockerignore` |
| **pnpm workspaces + Turborepo** | Monorepo build | Shared dependencies, workspace links, cached typecheck/test/build orchestration | `pnpm-workspace.yaml`, `turbo.json`, `pnpm-lock.yaml` |
| **Prisma / PostgreSQL** | Data | Typed data access, migrations, seed, relational integrity | `src/database/prisma/schema.prisma`, migration, `seed.ts` |

**Design-tool note:** Figma is the listed front-end design tool and the team's completed,
publicly viewable design/prototype file: wireframes, high-fidelity role screens, component
library/UI kit and clickable prototype are in the Figma project linked above (sharing: anyone
with the link can view). Its logo/shelf direction is implemented as code-only shared components
(`BrandLogo.tsx` and `BookshelfArt.tsx`, the latter reused from the Create Account screen) and
applied consistently to the landing, login and register screens with no bitmap image assets.
Stitch complements Figma by generating the 15-screen high-fidelity set and the custom
reading-room design system, exported to `docs/design/UI_Mockups.pdf`; the exported Figma/Stitch
handoff evidence (11 wireframes, component-library sheet, prototype flow map) is indexed in
[`docs/design/figma/README.md`](../design/figma/README.md) and
[`docs/design/README.md`](../design/README.md). A standalone summary is available in
[`Tool_Plan.md`](Tool_Plan.md), and the presentation/demo runbook is in
[`Presentation_and_Demo_Script.md`](Presentation_and_Demo_Script.md).

---

## 3. Component design

### 3.1 System structure

The system follows a **hybrid hierarchical + event-driven** architecture. The Next.js app acts
as UI composition layer and BFF, forwarding `/api/*` calls to seven services via
`next.config.mjs` rewrites. Synchronous commands/queries flow through REST/OpenAPI; side effects
flow as domain events over Redis Streams. All services share one PostgreSQL database for the
academic deployment while retaining clear table ownership and bounded contexts.

**Shared-database boundary note:** All services use one PostgreSQL instance in this academic
deployment for reproducible packaging, but each service owns its tables and **no service reads
another service's operational tables**. `patron-service` eligibility calls published REST
interfaces: auth user summary (`/api/users/:id/summary`), circulation active-loan count
(`/api/loans/patron/:patronId/active-count`) and fine pending-count
(`/api/fines/patron/:patronId/pending-count`). `circulation-service` calls patron/catalog REST
endpoints; `fine-service` calls patron REST endpoints; `notification-service` resolves the
authenticated patron via patron REST and uses event payload recipient fields (no `patrons` table
read). `report-service` reads only report-owned read-model views (`report_overview`, `report_loans`, `report_fines`) created in migration
`20261228000000_report_read_models`. Writes/commands remain mediated through REST and Redis
events; a production split can assign separate databases without changing interface contracts.
Database-level concurrency guards (`20261228000100_concurrency_guards`) plus optimistic
compare-and-set updates protect borrow/return/renew/reserve/payment invariants.

The complete UML component diagram in ball-and-socket notation is available at
[`docs/design/UML_Component_Diagram.png`](../design/UML_Component_Diagram.png) (vector source:
[`UML_Component_Diagram.svg`](../design/UML_Component_Diagram.svg)).

```text
Browser
   │  HTTPS / React UI
   ▼
Next.js Web UI / BFF (3000) ── REST/OpenAPI rewrites ──► C1 auth-service (3001)
                                                        C2 patron-service (3002)
                                                        C3 catalog-service (3003)
                                                        C4 circulation-service (3004)
                                                        C5 fine-service (3005)
                                                        C6 notification-service (3006)
                                                        C7 report-service (3007)
C4/C5 ── publish events ──► Redis Streams `libtrack:events` ──► C6 notification-service
                                                    └──────────► C5 fine-service (loan.returned)
C1–C7 ── Prisma Client ──► PostgreSQL 16
C6 ── SMTP (mock) ──► Mailpit
```

### 3.2 Components, owners and interfaces

| Component | Owner | Responsibility | Provided interface (lollipop) | Required interface (socket) |
|---|---|---|---|---|
| **C1 auth-service** (3001) | Tesfamichael | Authentication, JWT issuance/verification, RBAC, user role/active administration, audit log | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/verify`, `GET /api/auth/me`, `GET /api/users`, `GET /api/users/:id`, `PATCH /api/users/:id/role`; Better Auth endpoints `/api/better-auth/*` | PostgreSQL (`users`, `accounts`, `sessions`, `verifications`, `audit_logs`) |
| **C2 patron-service** (3002) | Seid | Patron profile provisioning, membership numbers, patron search/status updates, eligibility evaluation | `GET/POST /api/patrons`, `GET/PATCH /api/patrons/:id`, `GET /api/patrons/me`, `GET /api/patrons/:id/eligibility` | JWT verification/RBAC shared kit; PostgreSQL (`patrons` only); eligibility calls auth user summary, circulation active-loan count and fine pending-count REST endpoints |
| **C3 catalog-service** (3003) | Yabets | Title/book metadata, physical copy inventory, barcode lookup, search/filter, copy status updates | `GET/POST /api/books`, `GET/PATCH /api/books/:id`, `POST /api/books/:id/copies`, `GET/PATCH /api/book-copies/:id`, `GET /api/catalog/search` | JWT/RBAC; PostgreSQL (`books`, `book_copies`) |
| **C4 circulation-service** (3004) | Selamawit | Loan issue/return/renew, reservations and FIFO hold queue, due-date/overdue calculations, domain events | `GET/POST /api/loans`, `GET /api/loans/:id`, `POST /api/loans/:id/return`, `POST /api/loans/:id/renew`, internal count `GET /api/loans/patron/:patronId/active-count`, `GET/POST /api/reservations`, `PATCH /api/reservations/:id/ready`, `PATCH /api/reservations/:id/cancel` | C1 JWT/RBAC; C2 eligibility/contact REST calls; C3 copy availability/status REST with atomic expectedStatus claim; PostgreSQL (`loans`, `reservations`); Redis event publisher |
| **C5 fine-service** (3005) — Fine & Payment Adapter | Yonas | Deterministic fine assessment/waiver, consumes reusable payment adapter package, receipt events, loan-event consumer | `GET /api/fines`, `GET /api/fines/me`, `POST /api/fines/assess`, `POST /api/fines/:id/waive`, `POST /api/payments/initiate`, `GET /api/payments/:reference`, `POST /api/payments/:reference/confirm`; internal eligibility count `GET /api/fines/patron/:patronId/pending-count` | C1 JWT/RBAC; C2 patron REST (contact/ownership); Redis consumption of `loan.returned`/`loan.overdue`; PostgreSQL (`fines`, `payments`); `@libtrack/payment-adapter`; Redis publisher |
| **C6 notification-service** (3006) | Thressa | Event consumption, templated in-app notifications, Mailpit mock email, unread count, mark read | Redis consumer group `notification-service`; `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/:id/read` | Redis Streams (`libtrack:events`); C2 patron REST `/api/patrons/me` for authenticated ownership; event payload recipient fields; PostgreSQL (`notifications` only); SMTP to Mailpit |
| **C7 report-service** (3007) | Wendemagegn | Operational overview, filtered loan/fine rows, CSV/PDF/XLSX exports | `GET /api/reports/overview`, `GET /api/reports/loans`, `GET /api/reports/fines`, `GET /api/reports/export?report=&format=csv\|pdf\|xlsx` | C1 JWT/RBAC; PostgreSQL report-owned read-model views (`report_overview`, `report_loans`, `report_fines`) only |
| **Web UI / BFF** (3000) | Group | Role-aware UI, auth context, route protection, API proxy/rewrites, Stitch design system | Browser routes `/`, `/login`, `/register`, `/dashboard`, `/catalog`, `/patrons`, `/circulation`, `/fines`, `/notifications`, `/reports`, `/users`; `/api/*` proxy | C1–C7 OpenAPI REST interfaces |
| **PostgreSQL 16** | Infrastructure | Persistent relational data, constraints, migrations | Relational data via Prisma Client | — |
| **Redis 7 Streams** | Infrastructure | Event stream, consumer groups, ACK/replay semantics | Stream `libtrack:events` (`XADD`/`XREADGROUP`/`XACK`) | — |
| **Mailpit** | Infrastructure | Mock SMTP capture + inbox UI for safe demos | SMTP `localhost:1025`, UI `localhost:8025` | — |

Shared cross-cutting code lives in `src/packages/contracts` (types and event names) and
`src/packages/service-kit` (JWT/RBAC guards, event publisher/consumer helpers, validation/error
conventions). The database package `src/database` owns the Prisma schema and seed.

**Payment adapter package boundary:** the reusable provider-neutral adapter is now a separate
workspace package `@libtrack/payment-adapter` (`src/packages/payment-adapter`) with its own
`PaymentGateway` interface, `MockPaymentGateway`, `StripePaymentGateway`, and package test suite.
`fine-service` remains the **Fine & Payment Adapter** business component and consumes the
package through the injected `PAYMENT_GATEWAY` token. The package is built as a workspace
dependency inside the fine-service image; it is not a separately deployed runtime service, so
it has its own package tests but no standalone Dockerfile (the nine deployable images remain the
seven services, web and database bootstrap). Two providers implement the interface:
- `MockPaymentGateway` (`src/packages/payment-adapter/src/mock-payment.gateway.ts`, default): deterministic offline sandbox.
- `StripePaymentGateway` (`src/packages/payment-adapter/src/stripe-payment.gateway.ts`, opt-in with `PAYMENT_PROVIDER=stripe`):
  **Stripe test-mode** adapter calling Stripe's REST API for test PaymentIntents and confirming
  with a Stripe test payment method (`pm_card_visa` by default). It requires
  `PAYMENT_SANDBOX=true` and a test secret key (`sk_test_...`); live keys (`sk_live_...`) and
  non-sandbox mode are rejected before any network call. No real charges, card details, or live
  credentials are used. Unit tests mock `fetch` to verify request shape, status mapping and
  live-key refusal; the default deployment remains `mock` so the demo works offline.

### 3.3 Interface contracts

**Synchronous REST — OpenAPI 3 contracts (7 files)**

| Contract | Service | Representative paths |
|---|---|---|
| [`openapi-auth.yaml`](../contracts/openapi-auth.yaml) | C1 auth | `/api/auth/*`, `/api/users/*` |
| [`openapi-patron.yaml`](../contracts/openapi-patron.yaml) | C2 patron | `/api/patrons/*` |
| [`openapi-catalog.yaml`](../contracts/openapi-catalog.yaml) | C3 catalog | `/api/books/*`, `/api/book-copies/*`, `/api/catalog/*` |
| [`openapi-circulation.yaml`](../contracts/openapi-circulation.yaml) | C4 circulation | `/api/loans/*`, `/api/reservations/*` |
| [`openapi-fine.yaml`](../contracts/openapi-fine.yaml) | C5 fine/payment | `/api/fines/*`, `/api/payments/*` |
| [`openapi-notification.yaml`](../contracts/openapi-notification.yaml) | C6 notification | `/api/notifications/*` |
| [`openapi-report.yaml`](../contracts/openapi-report.yaml) | C7 report | `/api/reports/*` including `csv`, `pdf`, `xlsx` export |

Contracts define bearer JWT security, error responses (`400`, `401`, `403`), pagination/limit
parameters where relevant, and typed schemas. `openapi-report.yaml` was updated in this
iteration to version 1.1.0 with PDF/XLSX export content types.

**Asynchronous events — AsyncAPI 2.6**

[`docs/contracts/asyncapi-events.yaml`](../contracts/asyncapi-events.yaml) documents all eight
`EVENT_NAMES` from `@libtrack/contracts`, the Redis Stream key `libtrack:events`, stream-entry
headers (`event`, `payload`), event envelope (`id`, `type`, `source`, `timestamp`, `data`),
event-specific payload schemas, producers, consumers, and status:

| Event | Producer | Consumer(s) | Status |
|---|---|---|---|
| `patron.registered` | patron-service | notification-service | implemented |
| `loan.created` | circulation-service | notification-service | implemented |
| `loan.returned` | circulation-service | notification-service, fine-service | implemented |
| `reservation.ready` | circulation-service | notification-service | implemented |
| `fine.assessed` | fine-service | notification-service | implemented |
| `fine.paid` | fine-service | notification-service | implemented |
| `loan.due_soon` | circulation-service (scheduler) | notification-service | contract reserved; CR-003 producer |
| `loan.overdue` | circulation-service (scheduler) | notification-service, fine-service | contract reserved; CR-003 producer; consumers already handle it |

The contract-validation integration test parses both the OpenAPI documents and AsyncAPI file
and verifies event coverage against the shared `EVENT_NAMES`, BFF rewrite coverage, security
schemes, and report export formats.

### 3.4 Composition and integration style

- **Composition style:** **Hybrid hierarchical + event-driven.** The web BFF composes
  synchronous request/response flows hierarchically (login → dashboard → catalog/patrons →
  circulation/fines → reports), while domain side effects fan out asynchronously through Redis.
- **Integration pattern:** **Mediated + loose coupling.** Next.js rewrites mediate browser
  traffic to services; REST calls between C4→C2/C3 are explicit, authenticated, and contract
  governed. Event producers (circulation, fine) do not compile-time depend on notification:
  they publish to the shared stream and consumers subscribe by group.
- **Trade-off:** A distributed system adds operational overhead compared with a monolith.
  LibTrack mitigates this with one-command Docker Compose infrastructure, shared contracts,
  health endpoints, retry-safe idempotent handlers, and CI. It avoids chatty synchronous chains
  by using events for notifications, fine assessment, and receipts, while reports read
  PostgreSQL for consistent snapshots.
- **Why seven services?** Each component corresponds to a bounded responsibility and owner,
  enabling independent code, tests, contracts, Docker images, and commit ownership as required
  by the course's individual-contribution rule.

---

## 4. Common reusable features

### 4.1 Authentication and roles (`auth-service` + web)

- **Reused component:** Better Auth with Prisma adapter via `@thallesp/nestjs-better-auth`,
  complemented by `@nestjs/jwt` for stateless service-to-service bearer tokens.
- **Provided interface:** `/api/auth/register`, `/api/auth/login`, `/api/auth/verify`,
  `/api/auth/me`, `/api/users` (ADMIN), `/api/users/:id/role` (ADMIN).
- **Roles:** `PATRON`, `LIBRARIAN`, `ADMIN`; guards reload active state from the database so
  deactivated users lose access immediately. Self-deactivation and self-demotion by an admin are
  rejected and audited.
- **UI:** split-screen Stitch sign-in with clickable synthetic demo accounts, registration page,
  auth context/localStorage token, protected routes, role-aware navigation, and an admin-only
  `/users` page for role/access changes.

### 4.2 Notification component (`notification-service`)

- **Trigger model:** consumes `libtrack:events` with consumer group `notification-service`.
- **Templates:** welcome, loan created, loan returned, due soon, overdue, fine assessed,
  fine paid, reservation ready.
- **Delivery:** persists an in-app notification (`IN_APP`) and sends a mock email to Mailpit
  (`SMTP localhost:1025`; inbox UI `localhost:8025`). No real email is sent.
- **UI:** `/notifications` shows the inbox, unread count, event type/channel/status/timestamp,
  and a **Mark read** action; sidebar/top-bar bell shows the unread badge/dot.

### 4.3 Report management component (`report-service`)

- **Queries:** `/api/reports/overview` (catalog/patron/loan/fine aggregates),
  `/api/reports/loans` (optional `status`, `patronId`, `limit`, `offset`),
  `/api/reports/fines` (optional `status`, `patronId`).
- **Export:** `/api/reports/export` supports:
  - `format=csv` — full row detail for overview, loans, fines;
  - `format=pdf` — formatted PDF 1.4 report with title, generation time, summary lines,
    paginated table, page footer (A4 landscape);
  - `format=xlsx` — valid OOXML workbook with styled header row, auto column widths, numeric
    cells for amounts/overdue days, and sheet per report type.
- **Read model:** migration `20261228000000_report_read_models` creates report-owned views
  `report_overview`, `report_loans`, `report_fines`; `ReportsService` queries only these views,
  not operational tables.
- **Implementation:** `csv.util.ts` (escaped CSV), `pdf.util.ts` (deterministic PDF writer),
  `xlsx.util.ts` (minimal OOXML SpreadsheetML zip writer), orchestrated in `ReportsService`.
  This avoids heavyweight native dependencies while satisfying the SCD requirement for PDF or
  Excel export.
- **UI:** `/reports` provides report/format selectors (CSV, PDF, XLSX), filter controls, live
  ledgers, and a server-side download flow.
- **Verification:** unit tests cover CSV/PDF/XLSX signatures and validation; live API export
  produced valid files (`file` confirms PDF 1.4 and Excel 2007+); PDF pages were rendered with
  `pdftoppm` and the XLSX opened/converted by LibreOffice.
- **Follow-up:** additional date-range/category filters remain CR-002 scope.

### 4.4 Payment adapter (`fine-service`)

- **Adapters:** reusable package `@libtrack/payment-adapter` (`src/packages/payment-adapter`)
  provides `MockPaymentGateway` (default deterministic offline sandbox) and opt-in
  `StripePaymentGateway` (**Stripe test mode only**; `PAYMENT_PROVIDER=stripe`,
  `PAYMENT_SANDBOX=true`, `sk_test_...`; live keys refused) behind the `PaymentGateway`
  interface; the package has its own tests and is injected into `fine-service`. Fine calculation
  uses `FINE_DAILY_RATE` (default **10.00 ETB/day**); seeded 6-day overdue fine = 60.00 ETB.
- **Flow:** `POST /api/payments/initiate` creates a pending payment (mock) or Stripe test
  PaymentIntent; `POST /api/payments/:reference/confirm` confirms via mock or Stripe test payment
  method, marks the fine `PAID`, and publishes `fine.paid`; notifications generate the receipt.
  No card details are collected and no real funds move.
- **UI:** staff fines page supports assessment, waiver, and sandbox payment; patron fines page
  shows the patron's own fines and a sandbox pay action with payment history.
- **Stripe test-mode integration:** implemented behind the same `/api/payments/*` contract,
  `PaymentProfile.provider`, and `fine.paid` event. `STRIPE_CURRENCY` defaults to `usd` with
  synthetic test amounts; `STRIPE_TEST_PAYMENT_METHOD` defaults to `pm_card_visa`. The adapter
  uses Stripe REST API via Node `fetch` (no SDK dependency) and refuses live keys or
  `PAYMENT_SANDBOX` not set to `true`; no real Stripe secret keys or charges are part of the
  submission.

---

## 5. Compliance with Section 5 of the assignment

| Requirement | How LibTrack satisfies it | Evidence |
|---|---|---|
| At least 5 components with clear responsibility, provided and required interfaces | 7 business services + Web UI/BFF + infrastructure components, each with explicit provided/required interfaces | Section 3.2 table; `docs/architecture.md` §2–3; each service README |
| UML component diagram (ball-and-socket) | Full diagram showing provided lollipops, required sockets, REST tree, sync eligibility/copy-status assemblies, Redis event flow, PostgreSQL bus, Mailpit SMTP | [`docs/design/UML_Component_Diagram.png`](../design/UML_Component_Diagram.png) / `.svg` |
| Interface contracts (OpenAPI/AsyncAPI) | 7 OpenAPI 3 files + AsyncAPI 2.6 event contract; all eight event names covered with schemas/producers/consumers | `docs/contracts/`; `tests/integration/contract-validation.test.mjs` |
| Reuse of existing components/libraries/services + Chapter 5 evaluation | Better Auth, NestJS, Prisma, PostgreSQL, Redis Streams, Mailpit, Next.js/React/Tailwind, Docker; selection criteria, alternatives, trade-offs and evidence documented | [`docs/scd/Chapter5_Reuse_Evaluation.md`](Chapter5_Reuse_Evaluation.md) |
| Composition style and integration pattern | Explicitly stated: hybrid hierarchical + event-driven; mediated + loose coupling; rationale and trade-offs | Section 3.4; `docs/architecture.md` §6 |
| Packaging: each deployable component in own container image + compose runs whole system | Dockerfile for C1–C7, web, and database migration/seed; reusable `@libtrack/payment-adapter` package is built into the fine-service image; root `docker-compose.yml` defines services, PostgreSQL, Redis, Mailpit, health checks, migration/seed bootstrap; `.dockerignore` and `CI=true` pnpm installs make builds non-interactive | `src/services/*/Dockerfile`, `src/apps/web/Dockerfile`, `src/database/Dockerfile`, `src/packages/payment-adapter/package.json`, `docker-compose.yml` |
| Testing: unit tests per component + at least one integration/contract test | Jest tests in services, Vitest/Testing Library in web, Node contract suite, and a real Redis Streams cross-component event test (circulation producer → fine consumer) run in CI; plus executable Playwright UI smoke script | `pnpm test` (includes `fines.event-flow.spec.ts`), `pnpm test:integration`, `.github/workflows/ci.yml` (Redis service), `tests/integration/`, `tests/e2e/ui_smoke.py` |

### 5.1 Packaging and runtime

- `docker-compose.yml` declares `postgres`, `redis`, `mailpit`, `db-migrate` (Prisma deploy +
  synthetic seed), `auth-service`, `patron-service`, `catalog-service`, `circulation-service`,
  `fine-service`, `notification-service`, `report-service`, and `web`.
- Each service image builds its workspace dependency closure with
  `pnpm --filter @libtrack/<service>... build` and runs `node dist/main.js`.
- `db-migrate` runs `prisma:deploy` and the seed before dependent services start.
- During final verification the `auth-service` image was rebuilt successfully after fixing
  pnpm non-interactive installs; the full service stack was also exercised locally against the
  Docker PostgreSQL/Redis/Mailpit infrastructure and live API/web smoke checks.
- Health endpoints are exposed at `/health` on ports `3001–3007`; the web app is served on
  `3000`.

### 5.2 Testing evidence

| Layer | Tool / command | Coverage / result at finalization |
|---|---|---|
| Services & reusable package | Jest (`pnpm --filter @libtrack/<service> test`) + package Node tests (`pnpm --filter @libtrack/payment-adapter test`) | Auth, patron, catalog, circulation, fine/payment, notification templates, report service. Report: 2 suites / 10 tests incl. empty reports, Unicode/XML/CSV metacharacters, long cells and multi-page PDF. Fine: 3 suites / 11 tests incl. real Redis Streams `fines.event-flow.spec.ts`. Patron: 12 tests incl. expired/suspended and eligibility via REST. Catalog: 11 tests incl. atomic expected-status conflict. Circulation: 13 tests incl. concurrent copy-claim/return/renew guards. `@libtrack/payment-adapter`: 5 package tests incl. Stripe API failure + live-key/sandbox rejection. |
| Web | Vitest + Testing Library (`pnpm --filter @libtrack/web test`) | 3 files / 6 tests passed: API client, formatting/status tones, StatusBadge; web typecheck and production build passed |
| Contract/integration | `pnpm test:integration` (Node test runner) + fine-service Jest event-flow | 5 contract tests passed: OpenAPI presence/structure, BFF rewrite coverage, security/errors, AsyncAPI event coverage, CSV/PDF/XLSX report contract. Cross-component test: `circulation-service` publishes `loan.returned` through the shared `EventsService` to Redis; real `FinesEventConsumer` consumes and invokes `assessFine` (Redis DB 15 isolated). CI provides a Redis service container. |
| End-to-end smoke | `tests/e2e/ui_smoke.py` (Playwright + Chrome) against live local stack | Public pages; admin + patron login; all routes; sticky sidebar/top bar under scroll; catalog search; eligibility; PDF + XLSX downloads verified; patron routes; zero console/page errors; screenshots in `docs/design/screenshots/` |
| Export verification | Live `GET /api/reports/export` | CSV, PDF and XLSX produced for overview/loans/fines; PDF magic `%PDF-1.4`, XLSX zip integrity + LibreOffice open/convert succeeded |
| Clean-copy validation | Fresh working-tree copy without `node_modules`/build outputs; `pnpm install --offline --frozen-lockfile --ignore-scripts` → `pnpm db:generate` → `pnpm typecheck` → `pnpm test` | Clean workspace resolved 749 packages with frozen lockfile; typecheck passed for all 12 packages; full `pnpm test` passed (16 turbo tasks) including the new payment-adapter package; migrations `report_read_models` + `concurrency_guards` applied successfully to PostgreSQL 16 |

---

## 6. User interface design and implementation

- **Design direction:** *A campus reading room, edited for the screen* — Reading Paper
  `#F3EFE5`, Warm Surface `#FFFDF8`, Pine Night `#10261F`, Library Ink `#12211B`, Quiet Ink
  `#53625A`, Burnt Sienna `#B44A28`, with Sage/Amber/Rose semantic surfaces. Typography:
  Epilogue headlines, Geist body/UI, JetBrains Mono folio labels; 8px radius; asymmetric
  splits/bento grids; fine rules instead of heavy shadows.
- **Figma design source:** the team's interactive Figma project is
  <https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1>;
  its brand direction (logo and shelves) is implemented with code-only shared components
  `BrandLogo.tsx` and `BookshelfArt.tsx` reused across landing, login and register.
- **Figma handoff evidence:** `docs/design/figma/` contains the completed Figma access notes and
  exported evidence: 11 low-fidelity wireframes, a component-library/UI-kit reference sheet, and
  a prototype flow map. The live Figma file is complete, publicly viewable (anyone with the link
  can view), and holds the wireframes, hi-fi screens, shared component library and clickable
  prototype.
- **Stitch outputs:** 15 screens — Landing, Sign in, Create account, Admin Dashboard, Patron
  Dashboard, Catalog & Copy Inventory, Patron Management, My Membership, Circulation & Holds,
  Patron Circulation & Holds, Fines & Sandbox Payments, My Fines, Notifications, Membership &
  Fee Reports, Admin Users & Roles — all linked in `docs/design/README.md` and exported in
  `docs/design/UI_Mockups.pdf`.
- **Brand/shelf implementation:** `BrandLogo.tsx` reproduces the three-spine book mark over a
  shelf rule with Epilogue wordmark (light/dark tones); `BookshelfArt.tsx` reuses the code
  book-shelf composition from the Create Account screen on the landing hero card and
  sign-in/registration panels (no bitmap assets).
- **Implementation:** Tailwind v4 theme tokens in `globals.css`; shared `AppShell` with a fixed
  sticky Pine Night sidebar and sticky top bar; role-aware navigation; shared UI primitives
  (buttons with 44px targets/focus rings, inputs, status pills, alerts, empty states); public
  landing/login/register pages; authenticated pages listed in `src/apps/web/README.md`.
- **Data grounding:** pages use live API data rather than static mock numbers; corrected during
  implementation to reflect seeded rules (10.00 ETB/day fine rate, max 3 active loans, returned
  loans excluded from active overdue counts, 4 titles / 7 copies / 5 available).
- **UX polish:** fixed sidebar behavior under scroll, sticky top bar, responsive tables with
  horizontal scrolling, filter toolbars that avoid awkward wrapping, accessible labels/focus
  rings, and synthetic-only notices.

---

## 7. Demo guide

1. Start the stack (or run services locally) and open `http://localhost:3000`.
2. Sign in with a demo account from the login page (click a synthetic account row):
   - **Admin:** `admin@libtrack.test` / `LibTrack@2026` — dashboard, users/roles, reports
     (CSV/PDF/XLSX), catalog staff tools, eligibility check, circulation desk, fine waiver.
   - **Librarian:** `librarian@libtrack.test` — circulation/fine/report operations.
   - **Patron:** `patron@libtrack.test` — overdue loan + 60.00 ETB pending fine; view My
     Membership, My Fines, pay sandbox, notifications, reserve a book.
   - **Eligible patron:** `abebe@libtrack.test` — eligible standing with a pending hold.
3. Open Mailpit at `http://localhost:8025` to inspect mock emails generated by event flows.
4. In Reports, choose a report and format (CSV/PDF/XLSX) and download.

---

## 8. Limitations and future work

1. **CR-001 (planned):** QR/barcode labels for physical copies and scan lookup in
   `catalog-service`/web using the `qrcode` library.
2. **CR-003 (planned):** configurable renewal grace period and scheduled `loan.due_soon` /
   `loan.overdue` producer. The AsyncAPI contract and notification/fine consumers already support
   these events.
3. **CR-002 follow-up:** additional advanced report filters (date ranges/categories) beyond the
   delivered status/patron filters and CSV/PDF/XLSX exports.
4. **Deployment:** the academic runtime uses one PostgreSQL database with service-owned tables;
   a production deployment could split databases or add an API gateway, observability stack, and
   secrets manager.
5. **Email/payment:** Mailpit and the payment adapters are deliberately sandbox-only.
   `MockPaymentGateway` is the default; `StripePaymentGateway` implements **Stripe test mode**
   (`PAYMENT_PROVIDER=stripe`, `PAYMENT_SANDBOX=true`, `sk_test_...`) and refuses live keys, so no
   real charges can occur. Stripe webhook handling is not required for the test-mode flow.

---

## 9. References, citations, and AI usage

Full citation details and the AI/automation usage log are maintained in
[`docs/scd/Citations_and_AI_Log.md`](Citations_and_AI_Log.md) and
[`docs/AI_Usage_Log.md`](../AI_Usage_Log.md). Primary references:

1. NestJS documentation — <https://docs.nestjs.com/>
2. Better Auth documentation — <https://www.better-auth.com/docs>
3. Prisma ORM documentation — <https://www.prisma.io/docs>
4. PostgreSQL 16 documentation — <https://www.postgresql.org/docs/16/>
5. Redis Streams / consumer groups — <https://redis.io/docs/latest/develop/data-types/streams/>
6. AsyncAPI 2.6 specification — <https://www.asyncapi.com/docs/reference/specification/v2.6.0>
7. OpenAPI 3.0 specification — <https://spec.openapis.org/oas/v3.0.3>
8. Next.js App Router documentation — <https://nextjs.org/docs/app>
9. React documentation — <https://react.dev/>
10. Tailwind CSS v4 documentation — <https://tailwindcss.com/docs>
11. Mailpit documentation — <https://mailpit.axllent.org/docs/>
12. Google Stitch — <https://stitch.withgoogle.com/>
13. Figma project (Library Management System) — <https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1>
14. Stripe test-mode payments documentation — <https://docs.stripe.com/testing>
15. Docker Compose documentation — <https://docs.docker.com/compose/>
16. Lucide icons — <https://lucide.dev/icons/>

**AI usage disclosure:** AI tools (OpenCode coding agent and Google Stitch via MCP) were used to
scaffold/implement code, draft documentation, generate UI designs, and build this report under
team direction. Every AI-assisted change must be understood and explained by the responsible
member during the presentation; the detailed log is in `docs/AI_Usage_Log.md`.
