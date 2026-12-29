# Figma Design File & Exported Handoff Evidence

**Status: complete and publicly accessible.**

The team's Figma file **Library Management System** is the front-end design source and clickable
prototype for LibTrack. It contains the complete low-fidelity wireframes, high-fidelity screens,
shared component library and prototype flow map.

- **Figma file / prototype:** <https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1>
- **Sharing:** anyone with the link can view (public review link; no sign-in required).
- **Figma contents:**
  - wireframes for audience, catalog, patron, circulation, fine/payment, notification and report flows;
  - high-fidelity role-aware screens for patron, librarian and admin users;
  - reusable component library / UI kit (buttons, inputs, badges, cards, navigation, tables, alerts,
    empty/loading states);
  - clickable prototype flow connecting landing → authentication → role dashboards → module flows.
- **Brand implementation:** the Figma/Stitch logo and shelf direction is implemented in code as
  shared components `BrandLogo.tsx` and `BookshelfArt.tsx`; no bitmap logo/shelf is required at runtime.

## Export evidence stored in the repository

These files are exported evidence from the Figma/Stitch design work and do not replace the live
Figma file. They are kept in-repo so markers can review the designs without opening an external tool.

### Wireframes (11 low-fidelity screens)
Stitch source project: `projects/10096416996853774576`
(<https://stitch.withgoogle.com/projects/10096416996853774576>).

| File | Stitch screen ID | Screen |
|---|---|---|
| `wireframes/wf-landing.png` | `7cd6be5ba0f64bc7907aabb54fd9e5a7` | Landing page |
| `wireframes/wf-login.png` | `f60bff2363df4f42a5d5a065ab630ea9` | Sign in |
| `wireframes/wf-register.png` | `a17d67c454aa4262aa434bc70ce9ee84` | Create account |
| `wireframes/wf-admin-dashboard.png` | `85f952ec4fc2442aab51059670ee56b6` | Admin dashboard |
| `wireframes/wf-catalog.png` | `dee57b4b63374613b3d12d77be90fcbe` | Catalog & copy inventory |
| `wireframes/wf-patrons.png` | `7d6e28f96b5d46729070f8d8b9138c19` | Patron management |
| `wireframes/wf-membership.png` | `69087d2c040246a4a2168f95f62f8a96` | My membership |
| `wireframes/wf-circulation.png` | `b77819746d0340d3bd2c4214b474488a` | Circulation & holds |
| `wireframes/wf-fines.png` | `3518af9edd6d4676b4dbfabf2843b909` | Fines & sandbox payments |
| `wireframes/wf-notifications.png` | `c2de1587b8cb428b9824f2ac4ac092ca` | Notifications |
| `wireframes/wf-reports.png` | `c2dcb776bfd64394b665aeccd7768e1d` | Membership & fee reports |

### High-fidelity screens, component library and prototype map
Stitch source project: `projects/6467981195359269486`
(<https://stitch.withgoogle.com/projects/6467981195359269486>).

- 15 high-fidelity role-aware screens are listed in [`../README.md`](../README.md) and exported in
  [`../UI_Mockups.pdf`](../UI_Mockups.pdf).
- Component library / UI kit: `component-library.png`
  (Stitch screen `f4ba0959f1b84e39987a9de602c5e1dd`).
- Prototype flow map: `prototype-flow-map.png`
  (Stitch screen `27c14fcbb6b1434f993d9d17ce237e72`).
- Runtime UI screenshots: [`../screenshots/`](../screenshots/).

## Live Figma prototype and component-library access

Open the Figma link above and use the page list/navigation in the file:

1. **Wireframes** — low-fidelity flow frames.
2. **Hi-Fi Mockups** — role-aware high-fidelity screens.
3. **Component Library** — reusable components and states.
4. **Prototype Flow / Screens** — connected clickable flow; use **Present** in Figma to run the
   prototype from the landing frame. The flow follows:
   - Landing → Sign in / Create account → role dashboard
   - Staff: Dashboard → Catalog → Circulation → Fines & Payments → Notifications → Reports →
     Users & Roles
   - Patron: Dashboard → Catalog → Circulation & Holds → My Fines → Notifications → My Membership

Share settings are set to **Anyone with the link can view**. The exported images in `wireframes/`,
`component-library.png` and `prototype-flow-map.png` are review backups of the live Figma content.

> Stitch was used as an AI-assisted design tool to generate the screen set, design system and
> handoff reference images. The Figma project is the team's shared design/prototype file and the
> authoritative design source; code components in `src/apps/web` implement the final UI.
