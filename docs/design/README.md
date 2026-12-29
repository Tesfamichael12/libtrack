# Design Assets

This folder anchors the SCD visual design and UML outputs.

## Figma front-end design tool (Section 3)

- Figma project **Library Management System**: <https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1>
- Team design direction and brand references are implemented as code-only components:
  `src/apps/web/src/components/BrandLogo.tsx` (logo recreated in code, dark/light tones) and
  `src/apps/web/src/components/BookshelfArt.tsx` (book-shelf composition taken from the Create
  Account screen and reused on the landing hero, sign-in and registration panels). No bitmap
  logo or shelf image is used in the app.
- Figma is the listed front-end design tool; Stitch is used as an additional design tool for the
  custom design system and screen generation.

## Stitch additional design tool

- Project: **LibTrack — Campus Library** (`projects/6467981195359269486`)
- Stitch URL: <https://stitch.withgoogle.com/projects/6467981195359269486>
- Design system: `assets/df9106b0614841568d8341bec4672070`
- Design rationale, brand/shelf updates and tokens: [`../../DESIGN.md`](../../DESIGN.md)
- All 15 high-fidelity screens are arranged on the Stitch canvas and use the custom design system (Reading Paper, Pine Night, Burnt Sienna, Epilogue, Geist, JetBrains Mono). No stock UI kit, gradient hero, purple/indigo palette, or centered generic landing page is used.

### Screen index

| Screen | Stitch screen ID |
| --- | --- |
| Campus Library Landing | `7c40dc6c883c47bf8490fb71100c39e8` |
| Sign in | `504b8cf75304469aa891170f204a2ee0` |
| Create account | `d163e1544b1b45e695848ad4aac91e4e` |
| Admin Dashboard | `ff13f52701834436a61cc200cf53a65a` |
| Patron Dashboard | `f12294c9e70a4ccc871727f5b257b9cd` |
| Catalog & Copy Inventory | `a5ff2e5a84d44abc8470e071a6c7a8fc` |
| Patron Management | `78c4561bb977436b8d8930321f0d7d43` |
| My Membership | `2abee1d90d6643f7aa2ecb91a49dfaae` |
| Circulation & Holds | `2d7f47a17f7041afb6bdf50ebec49dfa` |
| Patron Circulation & Holds | `2c0660e5c24a480e97ba2438743e9cbf` |
| Fines & Sandbox Payments | `7d772f79f9ab4ee8b80e0be8dca98740` |
| My Fines | `b44758e139d540d08cd33ecfa86284b7` |
| Notifications | `1f3a65aae0eb4f42b4e8da1910d90720` |
| Membership & Fee Reports | `fc7c56c7b5b7471db6c811c3006bdf3b` |
| Admin Users & Roles | `82dc0c6f1e7b4316aab30e6feb4a29c9` |

The implemented Next.js app in `src/apps/web` mirrors these designs, with small data-correctness fixes: seeded fine rate is **10.00 ETB/day**, patron active-loan limit is **3**, and returned loans are not counted as active overdue loans.

## Deliverables in this folder

- `UI_Mockups.pdf` — 17-page export: cover, design system overview, and all 15 Stitch screens.
- `figma/` — **completed Figma design file and exported handoff evidence**: live Figma link and sharing/prototype/component-library access notes (`figma/README.md`), 11 low-fidelity wireframes (`figma/wireframes/`), component-library reference sheet (`figma/component-library.png`), and prototype flow map (`figma/prototype-flow-map.png`).
- `UML_Component_Diagram.png` / `UML_Component_Diagram.svg` — ball-and-socket component diagram for C1–C7 + Web UI + PostgreSQL + Redis + Mailpit (C3 catalog, C4 circulation to match the report).
- `screenshots/` — live-app Playwright screenshots captured by `tests/e2e/ui_smoke.py` (landing, admin dashboard/catalog/reports, patron dashboard/fines).
- Figma + Stitch references and the live implementation notes are documented in `DESIGN.md` and `docs/scd/SCD_Final_Report.md`.
