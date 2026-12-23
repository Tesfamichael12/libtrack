# Commit Attribution Map — LibTrack (Group 8)

This file records each member's component ownership, branch chain order, placeholder Git identity, and commit range.

- **Starting scaffold commit (main):** `717f0d5` — `chore: scaffold LibTrack monorepo architecture`
- **Identity policy:** each member commits with their placeholder first-name username and `<firstname>@gmail.com`; identities can be replaced when real GitHub usernames/emails are provided.
- **Subtask branch naming:** `feat/<member>-<component>-<NN>-<slug>` (hyphen-separated; Git cannot store both `feat/x` and `feat/x/y` refs).
- **Chain rule:** each next component branch is created from the completed previous component branch tip; no cross-merges between component branches.

| Order | Member | Placeholder identity | Component | Component branch | Base/start commit | Work range | End commit | Status |
|---:|---|---|---|---|---|---|---|---|
| 1 | Tesfamichael | Tesfamichael <tesfamichael@gmail.com> | `auth-service` (C1) | `feat/tesfamichael-auth-service` | `717f0d5` | `e3e5413..57cf9b8` (+ attribution record commit) | `57cf9b8` | Complete |
| 2 | Seid | Seid <seid@gmail.com> | `patron-service` (C2) | `feat/seid-patron-service` | TBD | TBD | TBD | Pending |
| 3 | Yabets | Yabets <yabets@gmail.com> | `catalog-service` (C3) | `feat/yabets-catalog-service` | TBD | TBD | TBD | Pending |
| 4 | Selamawit | Selamawit <selamawit@gmail.com> | `circulation-service` (C4) | `feat/selamawit-circulation-service` | TBD | TBD | TBD | Pending |
| 5 | Yonas | Yonas <yonas@gmail.com> | `fine-service` (C5) | `feat/yonas-fine-service` | TBD | TBD | TBD | Pending |
| 6 | Wendemagegn | Wendemagegn <wendemagegn@gmail.com> | `notification-service` (C6) | `feat/wendemagegn-notification-service` | TBD | TBD | TBD | Pending |
| 7 | Thressa | Thressa <thressa@gmail.com> | `report-service` (C7) | `feat/thressa-report-service` | TBD | TBD | TBD | Pending |

## Subtask branches by component

### 1. Tesfamichael — auth-service

- Component branch: `feat/tesfamichael-auth-service`
- `feat/tesfamichael-auth-service-01-better-auth-schema-contract`
- `feat/tesfamichael-auth-service-02-auth-core-rbac-audit`
- `feat/tesfamichael-auth-service-03-tests-docs`

## Notes

- Update `End commit` and `Work range` after each component branch is completed.
- The final component branch tip becomes the source for the `pre-staging` → `staging` → `main` promotion PRs.

## Completed ranges

### 1. Tesfamichael — `auth-service` (C1)

- **Base/start commit:** `717f0d5`
- **Subtask 1:** `e3e5413` — Better Auth schema, auth OpenAPI contract, attribution map (`feat/tesfamichael-auth-service-01-better-auth-schema-contract`)
- **Subtask 2:** `3ed29a5` — Better Auth integration, JWT/RBAC guards, user administration, audit logging (`feat/tesfamichael-auth-service-02-auth-core-rbac-audit`)
- **Subtask 3:** `57cf9b8` — auth unit tests, docs, Chapter 5 reuse evaluation (`feat/tesfamichael-auth-service-03-tests-docs`)
- **Work range:** `e3e5413..57cf9b8` (based on `717f0d5`)
- **End commit:** `57cf9b8`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.
