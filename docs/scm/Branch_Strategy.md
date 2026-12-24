# Branch Strategy — LibTrack (Group 8)

This document records the branch model, chain workflow, member branch register, subtask branches, commit identity policy, and promotion path used for LibTrack. It is part of the SCM evidence set.

---

## 1. Protected/promotion branches

| Branch | Base | Purpose | Rules |
|---|---|---|---|
| `main` | scaffold `3ae0553` | Final release/baseline branch | Protected; no direct pushes; accepts PR only from `staging`; tags `BL1`, `v1.0.0`, `v1.1.0`, `BL2` are created here |
| `staging` | scaffold `3ae0553` | Pre-production validation | Protected; receives PR from `pre-staging`; promotes to `main` after validation |
| `pre-staging` | scaffold `3ae0553` | Integration branch for component branches | Protected; receives PRs from completed component branches in chain order |

Promotion path:

```text
component branch (last in chain)
        │ PR
        ▼
pre-staging ──PR──► staging ──PR──► main
                                      │
                                      ├── tag BL1 (docs/scaffold baseline)
                                      ├── tag v1.0.0 → Release v1.0
                                      ├── tag v1.1.0 → Release v1.1
                                      └── tag BL2
```

- During component development, `main`, `pre-staging`, and `staging` remained at scaffold commit `3ae0553`.
- All 7 component PRs were merged into `pre-staging` in chain order (tip `a1a8ed3`); `main` and `staging` remain at `3ae0553` until final promotion.
- No direct commits were made to `main`, `staging`, or `pre-staging` during component work.
- Promotions are reviewed PRs; every PR requires 1 review + passing CI. The team lead will open the final PRs/promotions when ready.

---

## 2. Component chain branches

Each member owns one component branch. The next member's component branch is **created from the previous member's completed component branch tip** (not by merging main into it). This produces a clean, linear history with no cross-component merge commits.

```text
main / pre-staging / staging (3ae0553)
  └── feat/tesfamichael-auth-service                         [C1 auth-service]
        └── feat/seid-patron-service                         [C2 patron-service]
              └── feat/yabets-catalog-service                [C3 catalog-service]
                    └── feat/selamawit-circulation-service   [C4 circulation-service]
                          └── feat/yonas-fine-service        [C5 fine-service]
                                └── feat/thressa-notification-service [C6 notification-service]
                                      └── feat/wendemagegn-report-service [C7 report-service]
```

### Chain rules

1. First component branch starts from `main` (`3ae0553`).
2. Each later component branch starts from the completed previous component branch tip.
3. Never merge one component branch into another; history stays linear.
4. Subtask branches are created from the component branch, worked sequentially, and merged back with fast-forward only (`git merge --ff-only`) so no merge commits appear.
5. Branch evidence is kept on the remote/local repository (do not delete subtask or component branches before audit).
6. Each component branch ends with a documentation record for attribution/branch tracking; the next branch starts from that final tip.

### Branch naming

| Branch type | Pattern | Example |
|---|---|---|
| Component chain branch | `feat/<github-username>-<component>` | `feat/tesfamichael-auth-service` |
| Subtask branch | `feat/<github-username>-<component>-<NN>-<slug>` | `feat/seid-patron-service-01-contract-shared-kit` |
| Change Request branch (later) | `cr/<CR-ID>-<slug>` | `cr/CR-001-qr-barcode-labels` |
| Docs branch (if needed) | `docs/<topic>` | `docs/scm-branch-strategy` |

> **Git ref note:** Git cannot store both `feat/foo` and `feat/foo/bar` at the same time. Therefore subtask branches use a hyphen before the number (`feat/<user>-<component>-01-<slug>`) instead of nesting under the component branch name.

---

## 3. Member / component branch register

| Order | Member | GitHub username | Email | Commit identity (name <email>) | Component | Component branch | Subtask branches | Status |
|---:|---|---|---|---|---|---|---|---|
| 1 | Tesfamichael | `Tesfamichael12` | `tesfamichael132@gmail.com` | `Tesfamichael12 <tesfamichael132@gmail.com>` | `auth-service` (C1) | `feat/tesfamichael-auth-service` | `-01-better-auth-schema-contract`, `-02-auth-core-rbac-audit`, `-03-tests-docs` | Complete |
| 2 | Seid | `seid19hulle` | `seid.hulle@aastustudent.edu.et` | `seid19hulle <seid.hulle@aastustudent.edu.et>` | `patron-service` (C2) | `feat/seid-patron-service` | `-01-contract-shared-kit`, `-02-patron-core`, `-03-tests-docs` | Complete |
| 3 | Yabets | `yab3ts` | `yabetsanon@gmail.com` | `yab3ts <yabetsanon@gmail.com>` | `catalog-service` (C3) | `feat/yabets-catalog-service` | `-01-contract-schema`, `-02-catalog-core`, `-03-tests-docs` | Complete |
| 4 | Selamawit | `selamawittefera` | `stefera292@gmail.com` | `selamawittefera <stefera292@gmail.com>` | `circulation-service` (C4) | `feat/selamawit-circulation-service` | `-01-contract-clients`, `-02-circulation-core`, `-03-tests-docs` | Complete |
| 5 | Yonas | `yonassolomon` | `yonas.solomonf@aastustudent.edu.et` | `yonassolomon <yonas.solomonf@aastustudent.edu.et>` | `fine-service` (C5) | `feat/yonas-fine-service` | `-01-contract-payment-adapter`, `-02-fine-payment-core`, `-03-tests-docs` | Complete |
| 6 | Thressa | `Thressamenilekk` | `thressamenilekk@gmail.com` | `Thressamenilekk <thressamenilekk@gmail.com>` | `notification-service` (C6) | `feat/thressa-notification-service` | `-01-contract-notification-engine`, `-02-event-consumer-mailpit`, `-03-tests-docs` | Complete |
| 7 | Wendemagegn | `wende12github` | `wendmagegn9412@gmail.com` | `wende12github <wendmagegn9412@gmail.com>` | `report-service` (C7) | `feat/wendemagegn-report-service` | `-01-contract-report-engine`, `-02-report-core-csv`, `-03-tests-docs` | Complete |

> **Swap note:** Thressa and Wendemagegn were swapped per team instruction: Thressa takes `notification-service` (C6, order 6); Wendemagegn takes `report-service` (C7, order 7). Wendemagegn's details: GitHub `wende12github`, email `wendmagegn9412@gmail.com`.

### Completed subtask branches — Tesfamichael (`auth-service`)

| Subtask branch | Commit | Contents |
|---|---|---|
| `feat/tesfamichael-auth-service-01-better-auth-schema-contract` | `243ebf4` | Better Auth Prisma schema, `openapi-auth.yaml`, attribution map, env/compose additions |
| `feat/tesfamichael-auth-service-02-auth-core-rbac-audit` | `0a3f381` | Better Auth + NestJS integration, JWT/RBAC guards, users service/controller, audit service |
| `feat/tesfamichael-auth-service-03-tests-docs` | `4087f0a` | Unit tests, auth README, Chapter 5 reuse evaluation, docs updates |
| Attribution record (on component branch) | `7cc8223` | Recorded `243ebf4..4087f0a` in attribution map |

### Completed subtask branches — Seid (`patron-service`)

| Subtask branch | Commit | Contents |
|---|---|---|
| `feat/seid-patron-service-01-contract-shared-kit` | `75d519b` | Branch strategy register, identity updates, shared `@libtrack/service-kit`, patron OpenAPI contract |
| `feat/seid-patron-service-02-patron-core` | `0d99d35` | Patron service/controller/module, profiles, eligibility, events, audit |
| `feat/seid-patron-service-03-tests-docs` | `e73504c` | Patron unit tests and README |

### Completed subtask branches — Yabets (`catalog-service`)

| Subtask branch | Commit | Contents |
|---|---|---|
| `feat/yabets-catalog-service-01-contract-schema` | `1bda677` | Catalog OpenAPI contract and shared domain types |
| `feat/yabets-catalog-service-02-catalog-core` | `1b3d22f` | Books, copies, search and inventory updates |
| `feat/yabets-catalog-service-03-tests-docs` | `484267c` | Catalog unit tests and README |

### Completed subtask branches — Selamawit (`circulation-service`)

| Subtask branch | Commit | Contents |
|---|---|---|
| `feat/selamawit-circulation-service-01-contract-clients` | `1a434b5` | Circulation OpenAPI contract, domain types and service URLs |
| `feat/selamawit-circulation-service-02-circulation-core` | `36a355a` | Borrow/return/renew/reservation service and clients |
| `feat/selamawit-circulation-service-03-tests-docs` | `7609c4f` | Circulation unit tests and README |

### Completed subtask branches — Yonas (`fine-service`)

| Subtask branch | Commit | Contents |
|---|---|---|
| `feat/yonas-fine-service-01-contract-payment-adapter` | `bffa26f` | Fine/payment OpenAPI contract, domain types, mock payment adapter |
| `feat/yonas-fine-service-02-fine-payment-core` | `f63a405` | Fines service, sandbox payments, event-driven assessment |
| `feat/yonas-fine-service-03-tests-docs` | `5217052` | Fine/payment unit tests and README |

### Completed subtask branches — Thressa (`notification-service`)

| Subtask branch | Commit | Contents |
|---|---|---|
| `feat/thressa-notification-service-01-contract-notification-engine` | `7cb00cf` | Notification OpenAPI contract and shared notification types |
| `feat/thressa-notification-service-02-event-consumer-mailpit` | `af60764` | Event consumer, templates, Mailpit email and notification endpoints |
| `feat/thressa-notification-service-03-tests-docs` | `1dc5b61` | Notification tests and README |

### Completed subtask branches — Wendemagegn (`report-service`)

| Subtask branch | Commit | Contents |
|---|---|---|
| `feat/wendemagegn-report-service-01-contract-report-engine` | `5f0c7d6` | Report OpenAPI contract, report domain types and identity update |
| `feat/wendemagegn-report-service-02-report-core-csv` | `7a4f9a6` | Overview, loan/fine reports and CSV export |
| `feat/wendemagegn-report-service-03-tests-docs` | `6683425` | Report/CSV unit tests and README |
| CI maintenance (on component branch) | `38083f1` | Add `pnpm-lock.yaml` and harden loan compensation cleanup (`Tesfamichael12 <tesfamichael132@gmail.com>`) |

---

## 4. Commit identity policy

- Each member commits with their own author **and** committer identity on their branch:
  - `git -c user.name="<name>" -c user.email="<email>" commit ...`
- Actual commit identity for each member is recorded in [`Commit_Attribution_Map.md`](Commit_Attribution_Map.md) and section 3 above.
- Placeholder/pending values are marked explicitly:
  - Tesfamichael's commits used `Tesfamichael12 <tesfamichael132@gmail.com>` (as established at auth-service time; GitHub handle `Tesfamichael12`).
  - Wendemagegn's identity: GitHub `wende12github`, email `wendmagegn9412@gmail.com` (arrived before report-service work began).
- When real identities are supplied, docs are updated for future commits; already-created history is not rewritten unless the team explicitly requests it.

---

## 5. Change Request branches (future v1.1)

- CR work uses `cr/CR-001-qr-barcode-labels`, `cr/CR-002-advanced-reports`, `cr/CR-003-grace-reminders`.
- Each CR branch starts from the appropriate baseline (v1.0/main after release) and follows PR → CI → review → merge, updating `docs/scm/change-control/` and `CI_Register.md`.

---

## 6. Branch protection & review rules

- Protected branches: `main`, `staging`, `pre-staging`.
- Every PR requires at least 1 review + green CI.
- No direct pushes to protected branches during component work.
- No force-pushes or history rewrites after review.
- Subtask merges into component branches must be fast-forward (no merge commits).
- Component branch chain order is fixed as listed in section 2 unless the team updates this document.
