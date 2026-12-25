# Software Configuration Management Plan (SCMP) — LibTrack

**Project:** LibTrack — Campus Library Book Borrowing System  
**Team:** Group 7 Code Worriors (7 members)  
**Status:** Draft placeholder — to be completed before `BL1` tag  
**Target length:** 5–7 pages when exported to PDF

Required sections (per SCM assignment):
1. Purpose & scope
2. Roles & responsibilities
3. CI identification + naming conventions
4. Versioning rules
5. Branching model — see [`Branch_Strategy.md`](Branch_Strategy.md) for the full branch register and chain/promotion workflow
6. Change control process
7. Baseline management
8. Tools used

## Branching model summary

- Protected promotion branches: `main`, `staging`, `pre-staging` (all initially at scaffold commit `717f0d5`).
- Component chain: `feat/tesfamichael-auth-service` → `feat/seid-patron-service` → `feat/yabets-catalog-service` → `feat/selamawit-circulation-service` → `feat/yonas-fine-service` → `feat/thressa-notification-service` → `feat/wendemagegn-report-service`.
- Each component branch is created from the previous completed component branch tip; subtask branches are fast-forward merged into their component branch.
- Promotion: reviewed PRs `component branch → pre-staging → staging → main`; tags from `main`: `BL1`, `v1.0.0`, `v1.1.0`, `BL2`.
- Full branch register, identity mapping, and subtask list are maintained in [`Branch_Strategy.md`](Branch_Strategy.md) and [`Commit_Attribution_Map.md`](Commit_Attribution_Map.md).
