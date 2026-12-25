# Commit Attribution Map — LibTrack (Group 7 Code Worriors)

This file records each member's component ownership, branch chain order, commit identity, and commit range.

- **Starting scaffold commit (main):** `717f0d5` — `chore: scaffold LibTrack monorepo architecture`
- **Branch model:** see [`Branch_Strategy.md`](Branch_Strategy.md)
- **Identity policy:** each member commits with their own author/committer identity; real usernames/emails replace placeholders when supplied.
- **Subtask branch naming:** `feat/<member>-<component>-<NN>-<slug>` (hyphen-separated; Git cannot store both `feat/x` and `feat/x/y` refs).
- **Chain rule:** each next component branch is created from the completed previous component branch tip; no merges between component branches.
- **Component order note:** Thressa and Wendemagegn were swapped: Thressa owns `notification-service` (C6); Wendemagegn owns `report-service` (C7) and is last.

| Order | Member | GitHub username | Email | Commit identity | Component | Component branch | Base/start commit | Work range | End commit | Status |
|---:|---|---|---|---|---|---|---|---|---|---|
| 1 | Tesfamichael | `Tesfamichael12` | `tesfamichael@gmail.com` *(placeholder)* | `Tesfamichael <tesfamichael@gmail.com>` | `auth-service` (C1) | `feat/tesfamichael-auth-service` | `717f0d5` | `e3e5413..57cf9b8` (+ record `73e5e72`) | `57cf9b8` | Complete |
| 2 | Seid | `seid19hulle` | `seid.hulle@aastustudent.edu.et` | `seid19hulle <seid.hulle@aastustudent.edu.et>` | `patron-service` (C2) | `feat/seid-patron-service` | `73e5e72` | `affcfce..7499218` (+ record commit) | `7499218` | Complete |
| 3 | Yabets | `yab3ts` | `yabetsanon@gmail.com` | `yab3ts <yabetsanon@gmail.com>` | `catalog-service` (C3) | `feat/yabets-catalog-service` | `1b65e19` | `3e9d1a9..6b3a9b6` (+ record commit) | `6b3a9b6` | Complete |
| 4 | Selamawit | `selamawittefera` | `stefera292@gmail.com` | `selamawittefera <stefera292@gmail.com>` | `circulation-service` (C4) | `feat/selamawit-circulation-service` | `ceff0b1` | `ab627bc..10627dc` (+ record commit) | `10627dc` | Complete |
| 5 | Yonas | `yonassolomon` | `yonas.solomonf@aastustudent.edu.et` | `yonassolomon <yonas.solomonf@aastustudent.edu.et>` | `fine-service` (C5) | `feat/yonas-fine-service` | `e168995` | `279c27f..d5fb173` (+ record commit) | `d5fb173` | Complete |
| 6 | Thressa | `Thressamenilekk` | `thressamenilekk@gmail.com` | `Thressamenilekk <thressamenilekk@gmail.com>` | `notification-service` (C6) | `feat/thressa-notification-service` | `398a6b9` | `ee48fdc..8b564e3` (+ record commit) | `8b564e3` | Complete |
| 7 | Wendemagegn | `wende12github` | `wendmagegn9412@gmail.com` | `wende12github <wendmagegn9412@gmail.com>` | `report-service` (C7) | `feat/wendemagegn-report-service` | `26b51e2` | `fdcc36b..ec58210` (+ record commit) | `ec58210` | Complete |

## Subtask branches by component

### 1. Tesfamichael — `auth-service` (C1) — complete

- Component branch: `feat/tesfamichael-auth-service` (`73e5e72` final tip)
- `feat/tesfamichael-auth-service-01-better-auth-schema-contract` — `e3e5413`
- `feat/tesfamichael-auth-service-02-auth-core-rbac-audit` — `3ed29a5`
- `feat/tesfamichael-auth-service-03-tests-docs` — `57cf9b8`

### 2. Seid — `patron-service` (C2) — complete

- Component branch: `feat/seid-patron-service`
- `feat/seid-patron-service-01-contract-shared-kit` — `affcfce`
- `feat/seid-patron-service-02-patron-core` — `e253c01`
- `feat/seid-patron-service-03-tests-docs` — `7499218`

### 3. Yabets — `catalog-service` (C3) — complete

- Component branch: `feat/yabets-catalog-service`
- `feat/yabets-catalog-service-01-contract-schema` — `3e9d1a9`
- `feat/yabets-catalog-service-02-catalog-core` — `98b1b42`
- `feat/yabets-catalog-service-03-tests-docs` — `6b3a9b6`

### 4. Selamawit — `circulation-service` (C4) — complete

- Component branch: `feat/selamawit-circulation-service`
- `feat/selamawit-circulation-service-01-contract-clients` — `ab627bc`
- `feat/selamawit-circulation-service-02-circulation-core` — `d81e967`
- `feat/selamawit-circulation-service-03-tests-docs` — `10627dc`

### 5. Yonas — `fine-service` (C5) — complete

- Component branch: `feat/yonas-fine-service`
- `feat/yonas-fine-service-01-contract-payment-adapter` — `279c27f`
- `feat/yonas-fine-service-02-fine-payment-core` — `524d3a7`
- `feat/yonas-fine-service-03-tests-docs` — `d5fb173`

### 6. Thressa — `notification-service` (C6) — complete

- Component branch: `feat/thressa-notification-service`
- `feat/thressa-notification-service-01-contract-notification-engine` — `ee48fdc`
- `feat/thressa-notification-service-02-event-consumer-mailpit` — `606dce8`
- `feat/thressa-notification-service-03-tests-docs` — `8b564e3`

### 7. Wendemagegn — `report-service` (C7) — complete

- Component branch: `feat/wendemagegn-report-service`
- `feat/wendemagegn-report-service-01-contract-report-engine` — `fdcc36b`
- `feat/wendemagegn-report-service-02-report-core-csv` — `1ba2c62`
- `feat/wendemagegn-report-service-03-tests-docs` — `ec58210`

## Notes

- Update `End commit` and `Work range` after each component branch is completed.
- The final component branch tip becomes the source for the `pre-staging` → `staging` → `main` promotion PRs.
- All actual/placeholder identities and pending status are recorded in `Branch_Strategy.md`.

## Completed ranges

### 1. Tesfamichael — `auth-service` (C1)

- **Base/start commit:** `717f0d5`
- **Subtask 1:** `e3e5413` — Better Auth schema, auth OpenAPI contract, attribution map (`feat/tesfamichael-auth-service-01-better-auth-schema-contract`)
- **Subtask 2:** `3ed29a5` — Better Auth integration, JWT/RBAC guards, user administration, audit logging (`feat/tesfamichael-auth-service-02-auth-core-rbac-audit`)
- **Subtask 3:** `57cf9b8` — auth unit tests, docs, Chapter 5 reuse evaluation (`feat/tesfamichael-auth-service-03-tests-docs`)
- **Attribution record commit:** `73e5e72`
- **Work range:** `e3e5413..57cf9b8` (based on `717f0d5`)
- **End commit:** `57cf9b8`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 2. Seid — `patron-service` (C2)

- **Base/start commit:** `73e5e72` (auth-service tip)
- **Subtask 1:** `affcfce` — branch register, identities, shared service kit, patron OpenAPI contract (`feat/seid-patron-service-01-contract-shared-kit`)
- **Subtask 2:** `e253c01` — patron profiles, lazy provisioning, eligibility, events, audit (`feat/seid-patron-service-02-patron-core`)
- **Subtask 3:** `7499218` — patron unit tests and README (`feat/seid-patron-service-03-tests-docs`)
- **Attribution record commit:** `1b65e19`
- **Work range:** `affcfce..7499218` (based on `73e5e72`)
- **End commit:** `7499218`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 3. Yabets — `catalog-service` (C3)

- **Base/start commit:** `1b65e19` (patron-service tip)
- **Subtask 1:** `3e9d1a9` — catalog OpenAPI contract and shared domain types (`feat/yabets-catalog-service-01-contract-schema`)
- **Subtask 2:** `98b1b42` — books, copies, search and inventory updates (`feat/yabets-catalog-service-02-catalog-core`)
- **Subtask 3:** `6b3a9b6` — catalog unit tests and README (`feat/yabets-catalog-service-03-tests-docs`)
- **Work range:** `3e9d1a9..6b3a9b6` (based on `1b65e19`)
- **End commit:** `6b3a9b6`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 4. Selamawit — `circulation-service` (C4)

- **Base/start commit:** `ceff0b1` (catalog-service tip)
- **Subtask 1:** `ab627bc` — circulation OpenAPI contract, domain types and service URLs (`feat/selamawit-circulation-service-01-contract-clients`)
- **Subtask 2:** `d81e967` — borrow, return, renew, reservation workflow (`feat/selamawit-circulation-service-02-circulation-core`)
- **Subtask 3:** `10627dc` — circulation unit tests and README (`feat/selamawit-circulation-service-03-tests-docs`)
- **Work range:** `ab627bc..10627dc` (based on `ceff0b1`)
- **End commit:** `10627dc`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 5. Yonas — `fine-service` (C5)

- **Base/start commit:** `e168995` (circulation-service tip)
- **Subtask 1:** `279c27f` — fine/payment OpenAPI contract, domain types, mock payment adapter (`feat/yonas-fine-service-01-contract-payment-adapter`)
- **Subtask 2:** `524d3a7` — fines service, sandbox payments, event consumer (`feat/yonas-fine-service-02-fine-payment-core`)
- **Subtask 3:** `d5fb173` — fine/payment unit tests and README (`feat/yonas-fine-service-03-tests-docs`)
- **Work range:** `279c27f..d5fb173` (based on `e168995`)
- **End commit:** `d5fb173`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 6. Thressa — `notification-service` (C6)

- **Base/start commit:** `398a6b9` (fine-service tip)
- **Subtask 1:** `ee48fdc` — notification OpenAPI contract and shared notification types (`feat/thressa-notification-service-01-contract-notification-engine`)
- **Subtask 2:** `606dce8` — event consumer, notification templates, Mailpit email, REST endpoints (`feat/thressa-notification-service-02-event-consumer-mailpit`)
- **Subtask 3:** `8b564e3` — notification template/service unit tests and README (`feat/thressa-notification-service-03-tests-docs`)
- **Work range:** `ee48fdc..8b564e3` (based on `398a6b9`)
- **End commit:** `8b564e3`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 7. Wendemagegn — `report-service` (C7)

- **Base/start commit:** `26b51e2` (notification-service tip)
- **Subtask 1:** `fdcc36b` — report OpenAPI contract, report domain types, Wendemagegn identity (`feat/wendemagegn-report-service-01-contract-report-engine`)
- **Subtask 2:** `1ba2c62` — overview, loan/fine reports and CSV export (`feat/wendemagegn-report-service-02-report-core-csv`)
- **Subtask 3:** `ec58210` — report and CSV unit tests, README (`feat/wendemagegn-report-service-03-tests-docs`)
- **Work range:** `fdcc36b..ec58210` (based on `26b51e2`)
- **End commit:** `ec58210`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.
