# Commit Attribution Map — LibTrack (Group 8)

This file records each member's component ownership, branch chain order, commit identity, and commit range.

- **Starting scaffold commit (main):** `3ae0553` — `chore: scaffold LibTrack monorepo architecture`
- **Branch model:** see [`Branch_Strategy.md`](Branch_Strategy.md)
- **Identity policy:** each member commits with their own author/committer identity; real usernames/emails replace placeholders when supplied.
- **Subtask branch naming:** `feat/<member>-<component>-<NN>-<slug>` (hyphen-separated; Git cannot store both `feat/x` and `feat/x/y` refs).
- **Chain rule:** each next component branch is created from the completed previous component branch tip; no merges between component branches.
- **Component order note:** Thressa and Wendemagegn were swapped: Thressa owns `notification-service` (C6); Wendemagegn owns `report-service` (C7) and is last.

| Order | Member | GitHub username | Email | Commit identity | Component | Component branch | Base/start commit | Work range | End commit | Status |
|---:|---|---|---|---|---|---|---|---|---|---|
| 1 | Tesfamichael | `Tesfamichael12` | `tesfamichael132@gmail.com` | `Tesfamichael12 <tesfamichael132@gmail.com>` | `auth-service` (C1) | `feat/tesfamichael-auth-service` | `3ae0553` | `243ebf4..4087f0a` (+ record `7cc8223`) | `4087f0a` | Complete |
| 2 | Seid | `seid19hulle` | `seid.hulle@aastustudent.edu.et` | `seid19hulle <seid.hulle@aastustudent.edu.et>` | `patron-service` (C2) | `feat/seid-patron-service` | `7cc8223` | `75d519b..e73504c` (+ record commit) | `e73504c` | Complete |
| 3 | Yabets | `yab3ts` | `yabetsanon@gmail.com` | `yab3ts <yabetsanon@gmail.com>` | `catalog-service` (C3) | `feat/yabets-catalog-service` | `e7bd522` | `1bda677..484267c` (+ record commit) | `484267c` | Complete |
| 4 | Selamawit | `selamawittefera` | `stefera292@gmail.com` | `selamawittefera <stefera292@gmail.com>` | `circulation-service` (C4) | `feat/selamawit-circulation-service` | `20003ed` | `1a434b5..7609c4f` (+ record commit) | `7609c4f` | Complete |
| 5 | Yonas | `yonassolomon` | `yonas.solomonf@aastustudent.edu.et` | `yonassolomon <yonas.solomonf@aastustudent.edu.et>` | `fine-service` (C5) | `feat/yonas-fine-service` | `12eeb3d` | `bffa26f..5217052` (+ record commit) | `5217052` | Complete |
| 6 | Thressa | `Thressamenilekk` | `thressamenilekk@gmail.com` | `Thressamenilekk <thressamenilekk@gmail.com>` | `notification-service` (C6) | `feat/thressa-notification-service` | `e3c3c28` | `7cb00cf..1dc5b61` (+ record commit) | `1dc5b61` | Complete |
| 7 | Wendemagegn | `wende12github` | `wendmagegn9412@gmail.com` | `wende12github <wendmagegn9412@gmail.com>` | `report-service` (C7) | `feat/wendemagegn-report-service` | `0c70c11` | `5f0c7d6..6683425` (+ record commit) | `6683425` | Complete |

## Subtask branches by component

### 1. Tesfamichael — `auth-service` (C1) — complete

- Component branch: `feat/tesfamichael-auth-service` (`7cc8223` final tip)
- `feat/tesfamichael-auth-service-01-better-auth-schema-contract` — `243ebf4`
- `feat/tesfamichael-auth-service-02-auth-core-rbac-audit` — `0a3f381`
- `feat/tesfamichael-auth-service-03-tests-docs` — `4087f0a`

### 2. Seid — `patron-service` (C2) — complete

- Component branch: `feat/seid-patron-service`
- `feat/seid-patron-service-01-contract-shared-kit` — `75d519b`
- `feat/seid-patron-service-02-patron-core` — `0d99d35`
- `feat/seid-patron-service-03-tests-docs` — `e73504c`

### 3. Yabets — `catalog-service` (C3) — complete

- Component branch: `feat/yabets-catalog-service`
- `feat/yabets-catalog-service-01-contract-schema` — `1bda677`
- `feat/yabets-catalog-service-02-catalog-core` — `1b3d22f`
- `feat/yabets-catalog-service-03-tests-docs` — `484267c`

### 4. Selamawit — `circulation-service` (C4) — complete

- Component branch: `feat/selamawit-circulation-service`
- `feat/selamawit-circulation-service-01-contract-clients` — `1a434b5`
- `feat/selamawit-circulation-service-02-circulation-core` — `36a355a`
- `feat/selamawit-circulation-service-03-tests-docs` — `7609c4f`

### 5. Yonas — `fine-service` (C5) — complete

- Component branch: `feat/yonas-fine-service`
- `feat/yonas-fine-service-01-contract-payment-adapter` — `bffa26f`
- `feat/yonas-fine-service-02-fine-payment-core` — `f63a405`
- `feat/yonas-fine-service-03-tests-docs` — `5217052`

### 6. Thressa — `notification-service` (C6) — complete

- Component branch: `feat/thressa-notification-service`
- `feat/thressa-notification-service-01-contract-notification-engine` — `7cb00cf`
- `feat/thressa-notification-service-02-event-consumer-mailpit` — `af60764`
- `feat/thressa-notification-service-03-tests-docs` — `1dc5b61`

### 7. Wendemagegn — `report-service` (C7) — complete

- Component branch: `feat/wendemagegn-report-service`
- `feat/wendemagegn-report-service-01-contract-report-engine` — `5f0c7d6`
- `feat/wendemagegn-report-service-02-report-core-csv` — `7a4f9a6`
- `feat/wendemagegn-report-service-03-tests-docs` — `6683425`

## Notes

- Update `End commit` and `Work range` after each component branch is completed.
- The final component branch tip becomes the source for the `pre-staging` → `staging` → `main` promotion PRs.
- All actual/placeholder identities and pending status are recorded in `Branch_Strategy.md`.

## Completed ranges

### 1. Tesfamichael — `auth-service` (C1)

- **Base/start commit:** `3ae0553`
- **Subtask 1:** `243ebf4` — Better Auth schema, auth OpenAPI contract, attribution map (`feat/tesfamichael-auth-service-01-better-auth-schema-contract`)
- **Subtask 2:** `0a3f381` — Better Auth integration, JWT/RBAC guards, user administration, audit logging (`feat/tesfamichael-auth-service-02-auth-core-rbac-audit`)
- **Subtask 3:** `4087f0a` — auth unit tests, docs, Chapter 5 reuse evaluation (`feat/tesfamichael-auth-service-03-tests-docs`)
- **Attribution record commit:** `7cc8223`
- **Work range:** `243ebf4..4087f0a` (based on `3ae0553`)
- **End commit:** `4087f0a`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 2. Seid — `patron-service` (C2)

- **Base/start commit:** `7cc8223` (auth-service tip)
- **Subtask 1:** `75d519b` — branch register, identities, shared service kit, patron OpenAPI contract (`feat/seid-patron-service-01-contract-shared-kit`)
- **Subtask 2:** `0d99d35` — patron profiles, lazy provisioning, eligibility, events, audit (`feat/seid-patron-service-02-patron-core`)
- **Subtask 3:** `e73504c` — patron unit tests and README (`feat/seid-patron-service-03-tests-docs`)
- **Attribution record commit:** `e7bd522`
- **Work range:** `75d519b..e73504c` (based on `7cc8223`)
- **End commit:** `e73504c`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 3. Yabets — `catalog-service` (C3)

- **Base/start commit:** `e7bd522` (patron-service tip)
- **Subtask 1:** `1bda677` — catalog OpenAPI contract and shared domain types (`feat/yabets-catalog-service-01-contract-schema`)
- **Subtask 2:** `1b3d22f` — books, copies, search and inventory updates (`feat/yabets-catalog-service-02-catalog-core`)
- **Subtask 3:** `484267c` — catalog unit tests and README (`feat/yabets-catalog-service-03-tests-docs`)
- **Work range:** `1bda677..484267c` (based on `e7bd522`)
- **End commit:** `484267c`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 4. Selamawit — `circulation-service` (C4)

- **Base/start commit:** `20003ed` (catalog-service tip)
- **Subtask 1:** `1a434b5` — circulation OpenAPI contract, domain types and service URLs (`feat/selamawit-circulation-service-01-contract-clients`)
- **Subtask 2:** `36a355a` — borrow, return, renew, reservation workflow (`feat/selamawit-circulation-service-02-circulation-core`)
- **Subtask 3:** `7609c4f` — circulation unit tests and README (`feat/selamawit-circulation-service-03-tests-docs`)
- **Work range:** `1a434b5..7609c4f` (based on `20003ed`)
- **End commit:** `7609c4f`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 5. Yonas — `fine-service` (C5)

- **Base/start commit:** `12eeb3d` (circulation-service tip)
- **Subtask 1:** `bffa26f` — fine/payment OpenAPI contract, domain types, mock payment adapter (`feat/yonas-fine-service-01-contract-payment-adapter`)
- **Subtask 2:** `f63a405` — fines service, sandbox payments, event consumer (`feat/yonas-fine-service-02-fine-payment-core`)
- **Subtask 3:** `5217052` — fine/payment unit tests and README (`feat/yonas-fine-service-03-tests-docs`)
- **Work range:** `bffa26f..5217052` (based on `12eeb3d`)
- **End commit:** `5217052`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 6. Thressa — `notification-service` (C6)

- **Base/start commit:** `e3c3c28` (fine-service tip)
- **Subtask 1:** `7cb00cf` — notification OpenAPI contract and shared notification types (`feat/thressa-notification-service-01-contract-notification-engine`)
- **Subtask 2:** `af60764` — event consumer, notification templates, Mailpit email, REST endpoints (`feat/thressa-notification-service-02-event-consumer-mailpit`)
- **Subtask 3:** `1dc5b61` — notification template/service unit tests and README (`feat/thressa-notification-service-03-tests-docs`)
- **Work range:** `7cb00cf..1dc5b61` (based on `e3c3c28`)
- **End commit:** `1dc5b61`
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.

### 7. Wendemagegn — `report-service` (C7)

- **Base/start commit:** `0c70c11` (notification-service tip)
- **Subtask 1:** `5f0c7d6` — report OpenAPI contract, report domain types, Wendemagegn identity (`feat/wendemagegn-report-service-01-contract-report-engine`)
- **Subtask 2:** `7a4f9a6` — overview, loan/fine reports and CSV export (`feat/wendemagegn-report-service-02-report-core-csv`)
- **Subtask 3:** `6683425` — report and CSV unit tests, README (`feat/wendemagegn-report-service-03-tests-docs`)
- **Work range:** `5f0c7d6..6683425` (based on `0c70c11`)
- **End commit:** `6683425`
- **Attribution record commit:** `bea5797`
- **CI maintenance commit:** `38083f1` — add `pnpm-lock.yaml` and harden circulation compensation cleanup (`Tesfamichael12 <tesfamichael132@gmail.com>`)
- **Merge style:** subtasks fast-forwarded into component branch; no merge commits.
