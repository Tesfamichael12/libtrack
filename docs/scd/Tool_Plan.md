# LibTrack — Tool Plan & Outputs

**Project:** LibTrack — Campus Library Book Borrowing System  
**Team:** Group 7 Code Worriors — 7 members (instructor-approved team size)  
**Course:** Software Component Design (SWEG5107)

The assignment requires at least two tools from Section 3, with a short plan stating why they
were chosen and what outputs they produced. LibTrack uses **GitHub** (repositories, PRs and CI)
and **Figma** (front-end design source and prototype), with **Google Stitch** as an additional
AI-assisted design system/screen generation tool, **Playwright** for UI verification, and
**Docker/pnpm** for reproducible builds.

| Tool | Section 3 area | Why chosen | Outputs / evidence |
|---|---|---|---|
| **GitHub** | Repositories + CI | One team repository; branch-per-feature and promotion workflow; pull requests; CI on every push; shared README and demo instructions | Repository `github.com/Tesfamichael12/libtrack`; 7 component histories; merged PRs; `.github/workflows/ci.yml`; `README.md`; `docs/scm/` branch/attribution records |
| **Figma** | Front-end design | Shared design source and interactive prototype for the front-end flows and brand direction; maintains wireframes, high-fidelity pages, a reusable component library and review links | **Completed public Figma file — Library Management System** (anyone with link can view): <https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1>. Contains wireframes, high-fidelity role screens, component library/UI kit and clickable prototype flow. Exported evidence in `docs/design/figma/` (11 wireframes, component library, prototype flow map, access notes); code logo/shelf components `BrandLogo`/`BookshelfArt`; rules in `DESIGN.md` |
| **Google Stitch** | Additional AI-assisted design tool | Generated a bespoke LibTrack design system and 15 complete high-fidelity screen states from the team's brief; used alongside Figma for exploration and final screen composition | Stitch project **LibTrack — Campus Library** (`projects/6467981195359269486`), design system `assets/df9106b0614841568d8341bec4672070`; 15 screens indexed in `docs/design/README.md`; exported 17-page `docs/design/UI_Mockups.pdf` |
| **Playwright + Chrome** | Additional verification tool | Executable UI smoke test in a real browser: login, role routes, sticky shell under scroll, catalog search, eligibility, PDF/XLSX downloads, patron routes, and screenshots | `tests/e2e/ui_smoke.py`; screenshots under `docs/design/screenshots/`; executed during finalization against the live stack |
| **GitHub Actions** | CI automation | Quality gate for every push/PR; installs with frozen lockfile, generates Prisma client, runs typecheck, service + web + cross-component event tests, contract tests, and build; provides a Redis service for the event-flow test | `.github/workflows/ci.yml` (with Redis service container and `pnpm test:integration`) |
| **Docker + Docker Compose** | Packaging/runtime | Independent image per component; reproducible stack with PostgreSQL, Redis, Mailpit, migration/seed, services and web | 9 Dockerfiles, `docker-compose.yml`, `.dockerignore`; non-interactive `CI=true pnpm install`; auth-service image rebuild verified |
| **pnpm + Turborepo** | Monorepo tooling | Workspace dependency links, deterministic installs, parallel typecheck/test/build | `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `turbo.json` |

## How Figma and Stitch are used together

- **Figma** is the listed front-end design tool: the team's completed interactive design file is
  <https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1>
  (public link, view access). It contains the low-fidelity wireframes, high-fidelity mockups,
  shared component library/UI kit and clickable prototype. The logo and shelf direction informed
  the shared code-only components: `BrandLogo.tsx` (three book spines over a shelf rule + wordmark,
  dark/light tones) and `BookshelfArt.tsx` (the two-row spine composition from the Create Account
  screen), reused on the landing, sign-in and registration screens without bitmap image assets.
- **Google Stitch** is an additional current design tool used to create the custom reading-room
  design system and all 15 high-fidelity screens. Its outputs are exported to `UI_Mockups.pdf`
  and stored in the Stitch project for comparison with the live Next.js implementation.
- The live implementation was verified against both references with `tests/e2e/ui_smoke.py`.

## Tool outputs map

| Artifact | Path |
|---|---|
| Figma interactive design/project | <https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1> |
| Stitch screen index + project URL | `docs/design/README.md` |
| Design tokens, logo/shelf references and page recaps | `DESIGN.md` |
| Mockup evidence PDF (17 pages) | `docs/design/UI_Mockups.pdf` |
| Completed Figma design file (wireframes, hi-fi screens, component library, clickable prototype) | <https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1> |
| Exported Figma/Stitch handoff evidence (wireframes, component reference sheet, prototype flow map, access notes) | `docs/design/figma/` |
| Screenshot evidence | `docs/design/screenshots/` |
| Ball-and-socket UML component diagram | `docs/design/UML_Component_Diagram.png` / `.svg` |
| OpenAPI + AsyncAPI contracts | `docs/contracts/` |
| CI workflow | `.github/workflows/ci.yml` |
| Test suites (unit + contract + live event-flow + UI smoke) | `src/services/**/*.spec.ts`, `src/apps/web/src/**/*.test.*`, `tests/integration/`, `tests/e2e/` |
| Setup/demo commands | `README.md`, `src/apps/web/README.md`, `src/database/README.md` |
