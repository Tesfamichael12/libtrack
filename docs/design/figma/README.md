# Figma Handoff Pack (from Stitch)

These assets were generated in Stitch for the Figma build. **Stitch cannot create a true clickable
Figma prototype or Figma component instances** — this folder gives you ready-to-import visuals,
wireframes, a component reference sheet and a flow map so you can assemble the Figma file quickly.

## Stitch projects

### 1. Wireframes (new Stitch project)
- Name: **LibTrack — Wireframes & Figma Handoff Pack**
- Project: `projects/10096416996853774576`
- URL: <https://stitch.withgoogle.com/projects/10096416996853774576>
- 11 low-fidelity grayscale wireframes (exported PNGs in `wireframes/`):

| File | Stitch screen ID | Screen |
|---|---|---|
| `wf-landing.png` | `7cd6be5ba0f64bc7907aabb54fd9e5a7` | Landing page |
| `wf-login.png` | `f60bff2363df4f42a5d5a065ab630ea9` | Sign in |
| `wf-register.png` | `a17d67c454aa4262aa434bc70ce9ee84` | Create account |
| `wf-admin-dashboard.png` | `85f952ec4fc2442aab51059670ee56b6` | Admin dashboard |
| `wf-catalog.png` | `dee57b4b63374613b3d12d77be90fcbe` | Catalog & copy inventory |
| `wf-patrons.png` | `7d6e28f96b5d46729070f8d8b9138c19` | Patron management |
| `wf-membership.png` | `69087d2c040246a4a2168f95f62f8a96` | My membership |
| `wf-circulation.png` | `b77819746d0340d3bd2c4214b474488a` | Circulation & holds |
| `wf-fines.png` | `3518af9edd6d4676b4dbfabf2843b909` | Fines & sandbox payments |
| `wf-notifications.png` | `c2de1587b8cb428b9824f2ac4ac092ca` | Notifications |
| `wf-reports.png` | `c2dcb776bfd64394b665aeccd7768e1d` | Membership & fee reports |

### 2. High-fidelity screens + handoff boards (existing Stitch project)
- Name: **LibTrack — Campus Library**
- Project: `projects/6467981195359269486`
- URL: <https://stitch.withgoogle.com/projects/6467981195359269486>
- 15 hi-fi screens: see `../README.md` for screen IDs (export from Stitch or use the existing `../UI_Mockups.pdf`).
- **Component Library & UI Kit** (new): screen `f4ba0959f1b84e39987a9de602c5e1dd` → `component-library.png`
- **Prototype Flow Map** (new): screen `27c14fcbb6b1434f993d9d17ce237e72` → `prototype-flow-map.png`

## How to import into Figma and finish the requirements

Figma file: <https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165>

1. **Create pages** in the Figma file:
   - `01 Wireframes`
   - `02 Hi-Fi Mockups`
   - `03 Component Library`
   - `04 Prototype Flow`
   - `05 Prototype Screens`
2. **Wireframes:** drag the PNGs from `wireframes/` onto `01 Wireframes` (or export directly from the
   Stitch wireframe project). Keep them labeled by flow.
3. **Hi-fi mockups:** export the 15 screens from Stitch (existing project) into `02 Hi-Fi Mockups`.
   The PNGs preserve the design; for editable Figma frames rebuild them or use your Figma plugin.
4. **Shared component library:** use `component-library.png` on `03 Component Library` as the
   visual reference. In Figma, recreate at least these as **components with variants/states**, then
   replace/cover screen elements with **instances**:
   - Buttons: primary, secondary/outlined, danger, ghost; default/hover/disabled
   - Inputs: text, select, textarea, search, checkbox; default/focus/error/disabled
   - Status badges: ACTIVE, AVAILABLE, PAID, RETURNED, PENDING, CHECKED_OUT, READY, OVERDUE,
     SUSPENDED, INACTIVE
   - Alerts, empty state, loading label
   - Sidebar nav (active/inactive) + top bar (role pill, bell, avatar)
   - Cards/panels: metric tile, module card, notice row, loan card, notification row,
     eligibility card, membership card, sandbox ledger row, ledger table row
5. **Clickable prototype:** in `05 Prototype Screens`, place the hi-fi frames and connect them per
   `prototype-flow-map.png` (use the flow map on `04 Prototype Flow`; remove the duplicate
   `My Membership` node while recreating if you rebuild the map):
   - Landing → Sign in / Create account → Dashboard
   - Staff: Dashboard → Catalog → Circulation → Fines & Payments → Notifications → Reports →
     Users & Roles
   - Patron: Dashboard → Catalog → Circulation & Holds → My Fines → Notifications → My Membership
   - Set the starting frame, use **Prototype → Present** to test, then **Share → Anyone with the
     link can view**, copy the **prototype link**.
6. **Repo evidence (send these back to me):**
   - Figma design link (current file: node `2-4165`)
   - Prototype link
   - Exported PDF/PNGs for: wireframes, hi-fi mockups, component library, prototype flow
   - Save under `docs/design/figma/` and I will update the SCD report/Tool Plan.

> Note: Stitch-generated PNGs are reference visuals, not editable Figma layers. The clickable
> prototype and real component instances must be created inside Figma.
