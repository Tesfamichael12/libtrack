# AI & Automation Usage Log

Per the course instructor's in-person guidance, AI tools and automation are allowed for this
project. This log records how AI/automation was used so the team can understand, verify, and
transparently document all work. Every member remains responsible for being able to explain the
code, design, contracts, and documents they present.

| Date | Tool / Automation | Member / Owner | What it was used for | Verified / understood by |
|---|---|---|---|---|
| 2026-12-22 | OpenCode agent | Group 7 Code Worriors / Tesfamichael (auth owner) | Initial monorepo scaffold, architecture and requirements drafts, Better Auth/Prisma schema changes, NestJS auth/RBAC/audit implementation, OpenAPI auth contract, unit tests | Automated typecheck/tests/CI passed; component owner to walk through at presentation |
| 2026-12-24 | OpenCode agent | Group 7 Code Worriors / database + web owners | Prisma migration, synthetic seed, docker-compose bootstrap, Dockerfile fixes | Migration/seed/login verified locally; CI passed; team review required |
| 2026-12-24 | Google Stitch (via MCP) | Group 7 Code Worriors / design | Created the LibTrack design system (`assets/df9106b0614841568d8341bec4672070`) and 15 high-fidelity screens from the team's design direction and seeded library content | Screens reviewed for consistency; exported to `docs/design/UI_Mockups.pdf`; live UI visually checked in Playwright |
| 2026-12-24 | OpenCode agent | Group 7 Code Worriors / web owners | Implemented the Stitch design tokens, shared UI components, fixed app shell (sticky sidebar/top bar), role-aware landing/auth/dashboard/catalog/patrons/circulation/fines/notifications/reports/users pages, and frontend tests | `pnpm --filter @libtrack/web typecheck`, 6 Vitest tests, production build, and Playwright smoke checks passed; team to review before submission |
| 2026-12-24 | OpenCode agent | Group 7 Code Worriors / report + SCD owners | Added report PDF/XLSX export utilities and tests, `openapi-report.yaml` 1.1.0 update, AsyncAPI 2.6 contract, Node contract-validation suite run in CI, UML ball-and-socket diagram, SCD final report, citations/AI log, presentation/demo plan | Report service: typecheck + 8 tests + build passed; contract tests: 5 passed; PDF/XLSX exports validated with `file`, `pdftoppm`, and LibreOffice; team to review report/diagrams |
| 2026-12-24 | Playwright + Chrome headless | Group 7 Code Worriors / verification | Automated login, route navigation, catalog filter, eligibility check, mark-read, role update, scroll-fixed shell, and screenshot capture | Test outputs reviewed during implementation; no real personal data used |
| 2026-12-25 | Figma design link + OpenCode agent | Group 7 Code Worriors / design + web | Figma project `Library Management System` link and code-version logo/shelf design from the Stitch Create Account screen were implemented as shared code components `BrandLogo.tsx` and `BookshelfArt.tsx` across landing/login/register; Stripe test-mode adapter implemented as opt-in sandbox provider with mock default and live-key refusal | UI verified in Playwright; Stripe adapter mocked in unit tests (no live key/network), sandbox-only; team review required before presentation |

## AI-use rules followed

- No secrets, credentials, or real personal/payment data were provided to AI tools or committed.
- Demo accounts and records are synthetic only and documented in `src/database/README.md`.
- AI-assisted code, contracts, diagrams, and documents are checked with automated tests where
  possible; the team must review and be ready to explain every part during the presentation.
- AI tools and automation are cited in `docs/scd/Citations_and_AI_Log.md` and the SCD final report.
