# LibTrack Requirements

**Project:** LibTrack — Campus Library Book Borrowing System  
**Team:** Group 7 Code Worriors (7 members)  
**Courses:** SCM Mini Project + Software Component Design (SWEG5107)

---

## 1. Purpose & scope

LibTrack digitizes the core workflows of a campus library:

- authenticate users and enforce role-based access
- maintain a catalog of books and physical copies
- register and validate library patrons
- borrow, return, renew, and reserve/hold books
- track due dates and overdue items
- calculate fines and process sandbox/mock payments
- send notifications and reminders
- generate operational and financial reports with export
- maintain an audit trail using synthetic data only

---

## 2. SCM minimum scope coverage

| SCM requirement | LibTrack implementation |
|---|---|
| Login/authentication page | `/login` page + `auth-service` JWT/RBAC |
| Main service/module list page | `/dashboard` module cards for Catalog, Patrons, Circulation, Fines, Notifications, Reports |
| Core functional action | Borrow/return/renew/reserve book copies via `circulation-service` |
| Simple database/JSON file | PostgreSQL 16 + Prisma schema + synthetic seed |
| Version control evidence | Monorepo with `main` + feature branches + promotion branches + commits |
| Change control | `CR-001`, `CR-002`, `CR-003` with Change Log |
| Baselines/releases | `BL1`, `v1.0.0`, `v1.1.0`, `BL2` with records/notes |

---

## 3. Functional requirements (v1.0 core)

### FR-1 Authentication & RBAC
- Users can register/login with email and password.
- System issues JWT access tokens and supports roles `PATRON`, `LIBRARIAN`, `ADMIN`.
- Admin can list users and assign roles / activate/deactivate accounts.
- Security-sensitive actions are recorded in an audit log.

### FR-2 Catalog & copy inventory
- Librarians/admins can create and update books and book copies.
- All authenticated users can search/filter books by title, author, category, or ISBN.
- Each copy has a unique barcode/label and availability state.

### FR-3 Patron membership & eligibility
- Patrons have a unique membership number, contact details, status, and expiry date.
- Eligibility checks consider status, expiry, and active loan limits.
- Suspended/expired patrons cannot borrow.

### FR-4 Circulation workflow
- Librarians can create a loan for an eligible patron and available copy.
- Loans have due dates; actions: return, renew (if allowed), reserve/hold.
- Overdue loans are flagged; reservations have a queue/ready state.
- Lifecycle events are published to Redis Streams.

### FR-5 Fines & sandbox payment
- Overdue/lost/damaged fines are calculated deterministically.
- Patrons can pay via a mock/sandbox payment adapter only (no real money).
- Payment confirmation updates fine status and emits `fine.paid`.

### FR-6 Notifications & reminders
- Event consumer creates in-app notifications and mock email via Mailpit.
- Due-soon and overdue reminders are scheduled (CR-003 enhances grace period).
- Patrons/librarians can view notifications and mark them read.

### FR-7 Reports & export
- Reports show loans, overdue items, fines collected, and catalog/patron summary.
- Users can filter by patron/status and export CSV, PDF, and XLSX.
- PDF/XLSX export was delivered for SCD report-management compliance; advanced date-range
  filters and additional report dimensions remain CR-002 follow-up work.

### FR-8 Audit log & synthetic seed
- Key actions (login, role change, loan, return, fine payment, CR actions) are audited.
- Seed script creates synthetic users, patrons, books/copies, loans, fines, notifications.

---

## 4. Non-functional requirements

- **Component boundaries:** 7 independent NestJS services, each with own Dockerfile, tests, and contract.
- **Contracts:** REST APIs documented with OpenAPI; events documented with AsyncAPI.
- **Packaging:** one `docker compose up` starts all services + PostgreSQL + Redis + Mailpit.
- **Testing:** unit tests for every component + at least one cross-component integration/contract test.
- **Quality:** strict TypeScript, validation, consistent error responses.
- **Security:** password hashing, JWT auth, RBAC guards, parameterized DB access via Prisma, secrets from environment variables.
- **Data:** synthetic/anonymized only; no real payment credentials.
- **Observability:** health endpoint on every service, structured logs.
- **AI/automation:** usage logged in `docs/AI_Usage_Log.md` and cited in reports.

---

## 5. SCD common features mapping

| Common feature | Component | Status |
|---|---|---|
| Authentication & roles | `auth-service` (`src/services/auth-service`) — Better Auth + JWT + RBAC + admin users | Implemented and UI-verified |
| Notification component | `notification-service` — Redis Streams consumer, templates, in-app inbox + Mailpit mock email | Implemented and UI-verified |
| Report management component | `report-service` — overview/loan/fine filters + CSV/PDF/XLSX export | Implemented and export-verified |
| Payment integration (sandbox/mock) | `fine-service` — `MockPaymentGateway` default + opt-in `StripePaymentGateway` (Stripe test mode only, live keys refused) | Implemented and sandbox-verified |

---

## 6. Change requests (post v1.0)

- **CR-001:** QR/barcode labels for book copies + scan lookup (`catalog-service`, web, tests).
- **CR-002:** Advanced report filters + PDF/XLSX export (`report-service`, web, tests).
- **CR-003:** Configurable renewal grace period + automated due-soon/overdue reminders (`circulation-service`, `fine-service`, `notification-service`, tests).
