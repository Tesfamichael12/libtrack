# Design Assets

This folder anchors the SCD visual design and UML outputs.

## Stitch source of truth

- Project: **LibTrack — Campus Library** (`projects/6467981195359269486`)
- Stitch URL: <https://stitch.withgoogle.com/projects/6467981195359269486>
- Design system: `assets/df9106b0614841568d8341bec4672070`
- Design rationale and tokens: [`../../DESIGN.md`](../../DESIGN.md)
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

## Pending exports

- `UI_Mockups.pdf` — final PDF export of the Stitch screens and shared component library for the SCD report.
- `UML_Component_Diagram` (`.png` / `.svg`) — ball-and-socket component diagram for C1–C7 + Web UI + PostgreSQL + Redis + Mailpit.
