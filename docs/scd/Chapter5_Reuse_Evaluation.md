# Chapter 5 Reuse Evaluation — LibTrack

**Project:** LibTrack — Campus Library Book Borrowing System  
**Team:** Group 7 Code Worriors  
**Course:** Software Component Design (SWEG5107)

This document evaluates the existing software components, libraries, and services reused by LibTrack. It applies the selection criteria from the course materials (functionality, compatibility, reliability, performance, scalability, ease of integration, maintainability, community support, security, and license/cost) and the reuse concepts from SCD Chapter 5 (reusing existing components, wrapping components as web services, microservices, API gateway, and asynchronous event-driven integration).

---

## 1. Reuse strategy

LibTrack follows a **buy/reuse-and-compose** strategy:

- We do **not** implement authentication cryptography, session persistence, password hashing, database migrations, HTTP routing, or SMTP handling from scratch.
- We reuse mature libraries/services and integrate them through **thin adapters/facades** so the business components depend on stable interfaces:
  - `auth-service` wraps **Better Auth** behind LibTrack's `/api/auth/*` contract and adds group-specific JWT/RBAC/audit logic.
  - `fine-service` wraps a deterministic mock payment provider behind a `PaymentGateway` adapter interface (sandbox only), with an opt-in `StripePaymentGateway` integration using **Stripe test mode** (REST API test PaymentIntents, `sk_test_...` only, live keys refused).
  - `notification-service` reuses **Mailpit** as a local SMTP capture service for safe demos.
  - `report-service` formats CSV with an internal util and implements lightweight PDF 1.4 / OOXML XLSX writers inside `pdf.util.ts` / `xlsx.util.ts` (no additional runtime package needed).
  - `catalog-service` will use **qrcode** for copy labels in CR-001 (planned; not part of the current deliverable).
- All services are packaged in their own Docker image and communicate through REST/OpenAPI and Redis Streams/AsyncAPI.
- The **Web UI** reuses Next.js/React/Tailwind CSS and a shared custom **Stitch** design system (reading-room palette, typography, components) instead of bespoke CSS per page.

---

## 2. Reuse evaluation matrix

| Reused component / library / service | Type | LibTrack component | Purpose | Why selected (criteria) | Alternatives considered |
|---|---|---|---|---|---|
| **NestJS 11** | Framework / library | All 7 services | Modular architecture, dependency injection, validation, guards, Jest testing | Functionality fit (modules/controllers/providers/guards); TypeScript-first; mature; large community; permissive MIT license; easy Docker packaging | Express only (less structure), Fastify-only (fewer built-ins), Spring Boot (different stack/team skill), Django (less TypeScript alignment) |
| **Better Auth + `@thallesp/nestjs-better-auth`** | Auth library + NestJS integration | `auth-service` | Credential accounts, password hashing/verification, email/password sign-up/sign-in, sessions | Reuse security-sensitive logic; Prisma adapter; framework-agnostic; active ecosystem; provides canonical `User`/`Account`/`Session`/`Verification` model; NestJS module handles mounting/body parsing; avoids custom crypto | Custom JWT + bcrypt (higher security risk), Passport.js (more glue code), Auth.js/NextAuth (Next.js-oriented), Keycloak (heavy external service for a simple SCM project), Auth0/Clerk (SaaS, data/cost/privacy concerns) |
| **`@nestjs/jwt`** | Library | `auth-service`, downstream services | Issue and verify stateless Bearer JWTs with user id + role claims | Simple, standard, works with Nest guards; supports service-to-service RBAC; no external identity server needed | Only session cookies (does not fit cross-service API calls cleanly); home-written JWT signing (avoid) |
| **Prisma ORM** | Library | Shared `@libtrack/database` package | Typed schema, migrations, query client, synthetic seeding | Type-safe PostgreSQL access; strong NestJS integration; migration workflow; reduces SQL boilerplate | TypeORM (weaker type inference), raw `pg` queries (more manual), Drizzle (less familiar to team) |
| **PostgreSQL 16** | Database service | All services (shared DB, service-owned tables) | Persistent storage and constraints | Reliable ACID relational DB; assignment-suggested; Docker-friendly; supports enums, foreign keys, JSON metadata | MySQL (less preference), SQLite (less production-realistic), MongoDB (weak relational integrity for loans/fines) |
| **Redis 7 Streams** | Message service | `circulation-service`, `fine-service`, `notification-service`, `report-service` | Async events and consumer groups | Lightweight, fast, simple Docker Compose setup; supports consumer groups; enough for project scale; lower operational overhead than Kafka | RabbitMQ (heavier management UI/exchange config), Kafka (overkill for campus project scale) |
| **Next.js (App Router) + React + Tailwind CSS** | Framework / UI library | `src/apps/web` | Web UI, dashboard, API gateway rewrites | Strong TypeScript, file routing, component model, SSR/CSR flexibility, easy Docker deployment; Tailwind enables consistent UI | Plain React + Vite (no built-in server rewrites), Angular (heavier for short timeline), server-rendered templates (less interactive) |
| **Mailpit** | Reusable service | `notification-service` | Mock SMTP server + inbox UI for local demos | Zero risk of sending real email; easy Docker container; inspectable inbox UI; ideal for sandbox/testing | Real SMTP (unsafe/cost), Ethereal (external dependency), custom mock log only (less demonstrative) |
| **`qrcode` (npm)** | Library | `catalog-service` (CR-001, planned) | QR/barcode-style labels for book copies | Small, focused, widely used, pure Node/JS generation; no external service | External QR API (network dependency), custom QR encoder (risk/effort) |
| **Internal `pdf.util.ts` + `xlsx.util.ts`** | Local modules | `report-service` | PDF 1.4 and OOXML XLSX export for reports | Small deterministic implementation with zero extra runtime dependencies; validated by unit tests and opened with `pdftoppm`/LibreOffice; good for offline academic build | `exceljs`+`pdfkit` (evaluated; heavier install and slow network resolution in build environment), LibreOffice headless (heavy/unreliable in container), CSV only (does not satisfy PDF/XLSX common feature) |
| **Docker + Docker Compose** | Tooling | Whole system | Independent packaging and reproducible local runtime | Required by SCD independent deployment; single command demo; isolates PostgreSQL/Redis/Mailpit/services | Kubernetes (too heavy for local demo), bare-metal scripts (less reproducible) |

---

## 3. Deep dive: Better Auth in `auth-service`

### 3.1 Why Better Auth was selected

Better Auth is an open-source TypeScript authentication library that provides:

- email/password sign-up and sign-in with secure credential hashing/verification;
- database-backed accounts and sessions using an adapter;
- a Prisma adapter that aligns with LibTrack's existing PostgreSQL/Prisma stack;
- a NestJS integration module (`@thallesp/nestjs-better-auth`) that mounts the Better Auth handler and supports raw-body handling required by the auth handler;
- extensible user fields, allowing LibTrack to store `role` (`PATRON`, `LIBRARIAN`, `ADMIN`) and `isActive`.

It satisfies the SCD Chapter 5 reuse principle: use an existing proven component for a well-understood concern, wrap it behind a stable interface, and keep domain-specific logic (LibTrack roles, audit logging, API response shape) in our own code.

### 3.2 Integration design

```text
Client / Web / Other services
        │
        │  LibTrack REST contract (/api/auth/register, /login, /verify, /me)
        ▼
NestJS AuthController → AuthService (wrapper)
        │                         │
        │                         ├─ Better Auth server API:
        │                         │    auth.api.signUpEmail(...)
        │                         │    auth.api.signInEmail(...)
        │                         │    shared Prisma adapter ──► PostgreSQL
        │                         │       users, accounts, sessions, verifications
        │                         │
        │                         ├─ NestJS JWT (@nestjs/jwt) → accessToken
        │                         └─ AuditService → audit_logs
        │
        │  Better Auth native endpoints
        └──────── /api/better-auth/*  (mounted by AuthModule, outside Nest guard pipeline)
```

- **Base path separation:** Better Auth's native handler is mounted at `/api/better-auth/*`; LibTrack's public contract remains `/api/auth/*`, preventing middleware capture conflicts and keeping interface names aligned across services.
- **Facade pattern:** `AuthService` maps `fullName` to Better Auth's required `name`, normalizes errors (conflict/unauthorized/bad request), issues JWT tokens with `role` claims, and updates `lastLoginAt`.
- **Reused schema:** Prisma has Better Auth's canonical `User`, `Session`, `Account`, and `Verification` models. Credentials are stored in `Account` (Better Auth convention), not in `User.passwordHash`.
- **Domain extension:** `role` and `isActive` are additional user fields. `JwtAuthGuard` reloads the current user from PostgreSQL to ensure deactivated accounts are rejected immediately.
- **Audit:** `AuditService` records registration, login, and role/status updates in `audit_logs` with actor, action, entity, and metadata.
- **Testing:** Unit tests cover registration, duplicate email conflict, login, inactive user rejection, invalid credentials, profile, role update rules, JWT guard, and role guard.

### 3.3 Reuse trade-offs and mitigations

| Trade-off | Mitigation |
|---|---|
| Better Auth expects `name` and stores passwords in `Account`, while our initial plan had `fullName`/password on `User` | Prisma schema extended to canonical Better Auth tables; API mapper keeps `fullName` in LibTrack responses |
| Better Auth catch-all handler could intercept `/api/auth/*` routes | Mounted at `/api/better-auth/*`; LibTrack contract remains `/api/auth/*` |
| Better Auth schema may evolve across versions | Pin `better-auth` / NestJS integration versions; keep `docs/contracts/openapi-auth.yaml` and tests updated |
| JWT role claims can become stale after role change | `JwtAuthGuard` checks current user in database for active status; future token refresh/rotation can be added |
| Session cookies vs stateless service-to-service JWT | Better Auth manages sessions/native flows; LibTrack adds `@nestjs/jwt` bearer tokens for service-to-service RBAC |

### 3.4 Alternatives considered

- **Custom bcrypt + JWT:** Fewer dependencies, but higher security risk (password policy, session handling, account records). Rejected.
- **Passport.js:** Mature but requires manual session/JWT strategy assembly; less complete account model than Better Auth. Rejected.
- **Auth.js / NextAuth:** Strong for Next.js apps, but LibTrack's auth authority is a separate NestJS microservice. Not a natural fit.
- **Keycloak:** Full IAM server; too heavy for a 9-day academic SCM/SCD project and adds an extra infrastructure service. Rejected.
- **Auth0 / Clerk:** Managed SaaS; conflicts with open-source/academic sandbox constraints and adds external dependency. Rejected.

---

## 4. Interface-contract reuse

Contracts are implemented and versioned centrally under `docs/contracts/`:

- `openapi-auth.yaml` — auth & user administration
- `openapi-patron.yaml` — patron service
- `openapi-catalog.yaml` — catalog service (copy-label endpoint reserved for CR-001)
- `openapi-circulation.yaml` — circulation service
- `openapi-fine.yaml` — fine/payment service
- `openapi-notification.yaml` — notification REST
- `openapi-report.yaml` — report service (v1.1.0, CSV/PDF/XLSX export)
- `asyncapi-events.yaml` — AsyncAPI 2.6 Redis Streams event contract (all 8 event names)

Each service's Docker image, OpenAPI/AsyncAPI contract, and tests are versioned together in the
monorepo to keep interfaces and implementations aligned. `tests/integration/contract-validation.test.mjs`
verifies contract presence, BFF rewrite coverage, security/error conventions, event coverage,
and the PDF/XLSX export contract in CI via `pnpm test:integration`.

---

## 5. Evidence and traceability

| Evidence | Location |
|---|---|
| Auth service implementation | `src/services/auth-service/src/auth/` |
| Better Auth configuration | `src/services/auth-service/src/auth/better-auth.config.ts` |
| Auth OpenAPI contract | `docs/contracts/openapi-auth.yaml` |
| Prisma Better Auth schema | `src/database/prisma/schema.prisma` |
| Auth unit tests | `src/services/auth-service/src/auth/**/*.spec.ts` |
| Event contract + strict validation | `docs/contracts/asyncapi-events.yaml`, `tests/integration/contract-validation.test.mjs` |
| Report exporters + tests | `src/services/report-service/src/reports/{pdf.util.ts,xlsx.util.ts,reports.service.spec.ts}` |
| Stitch design system + screens | `DESIGN.md`, `docs/design/README.md`, `docs/design/UI_Mockups.pdf` |
| UML component diagram | `docs/design/UML_Component_Diagram.png` / `.svg` |
| Component READMEs & interfaces | `docs/architecture.md`, `src/services/*/README.md` |
| Attribution map | `docs/scm/Commit_Attribution_Map.md` |
