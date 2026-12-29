# auth-service (C1)

**Component:** Authentication & Role Management Service · **Port:** 3001 · **Owner:** Tesfamichael (M1)

NestJS + TypeScript + Prisma + **Better Auth** service for LibTrack authentication, JWT bearer tokens, RBAC, user administration, and audit logging.

## Architecture

```text
LibTrack API (/api/auth/*, /api/users/*)
        │
        ▼
NestJS AuthController / UsersController
        │
        ├── AuthService wrapper ──► Better Auth server API ──► Prisma/PostgreSQL
        │        │                    (signUpEmail / signInEmail)  users, accounts,
        │        └── @nestjs/jwt JWT + AuditService                 sessions, verifications,
        │                                                           audit_logs
        │
        └── JwtAuthGuard + RolesGuard + @Roles() + @CurrentUser()
```

Better Auth's native handler is mounted by `@thallesp/nestjs-better-auth` at **`/api/better-auth/*`**. LibTrack's public contract endpoints remain under **`/api/auth/*`**.

## Responsibilities

- User registration and login via Better Auth (email + password)
- Password hashing/verification and account/session persistence via Better Auth + Prisma
- Stateless JWT access tokens (`sub`, `email`, `role`, `name`, `fullName`)
- RBAC with roles `PATRON`, `LIBRARIAN`, `ADMIN`
- Admin user listing, lookup, role/active-status updates
- Audit logging (`auth.register`, `auth.login`, `user.role.updated`)
- Health endpoint `/health`

## Endpoints

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Service health |
| POST | `/api/auth/register` | Public | Register a patron account and return JWT |
| POST | `/api/auth/login` | Public | Login and return JWT |
| GET | `/api/auth/verify` | Bearer JWT | Verify token and return current user |
| GET | `/api/auth/me` | Bearer JWT | Current profile from database |
| GET | `/api/users` | `ADMIN` | List all users |
| GET | `/api/users/:id/summary` | `LIBRARIAN`, `ADMIN` | Minimal user identity for service-to-service patron validation |
| GET | `/api/users/:id` | `ADMIN` | Get one user |
| PATCH | `/api/users/:id/role` | `ADMIN` | Update `role` and/or `isActive` |
| * | `/api/better-auth/*` | Better Auth | Native Better Auth handler (signup/signin/session) |

Contract: [`docs/contracts/openapi-auth.yaml`](../../../docs/contracts/openapi-auth.yaml)

## Data ownership

- `User` — Better Auth user fields (`name`, `email`, `emailVerified`, `image`) + LibTrack `role`, `isActive`, `lastLoginAt`
- `Session`, `Account`, `Verification` — Better Auth canonical tables
- `AuditLog` — actor, action, entity type/id, metadata JSON, timestamp

## Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | Service port (default `3001`) |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret for LibTrack Bearer JWT signing |
| `JWT_EXPIRES_IN` | Token lifetime (default `24h`) |
| `BETTER_AUTH_SECRET` | Secret for Better Auth |
| `BETTER_AUTH_URL` | Public base URL (e.g. `http://localhost:3001`) |
| `TRUSTED_ORIGINS` | Comma-separated allowed origins (e.g. `http://localhost:3000`) |
| `REDIS_URL` | Reserved for event publishing |

## Development / verification

```bash
pnpm --filter @libtrack/auth-service build
pnpm --filter @libtrack/auth-service typecheck
pnpm --filter @libtrack/auth-service test
```

> Note: final integration/deployment verification happens on the chosen hosting provider; local dependency installation was deferred by team decision.

## Tests

- `src/auth/auth.service.spec.ts` — registration, duplicate email, login, inactive account, invalid credentials, profile
- `src/auth/users.service.spec.ts` — user listing, lookup, role update, self-protection rules, audit event
- `src/auth/guards/jwt-auth.guard.spec.ts` — missing/invalid token, active user, inactive user
- `src/auth/guards/roles.guard.spec.ts` — no role requirement, role match, role mismatch, missing user
- `src/app.module.spec.ts` — health metadata

## Reuse rationale

Better Auth + `@thallesp/nestjs-better-auth` are reused for security-sensitive credential and session management. See [`docs/scd/Chapter5_Reuse_Evaluation.md`](../../../docs/scd/Chapter5_Reuse_Evaluation.md) for the Chapter 5 evaluation.
