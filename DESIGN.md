# Design System: LibTrack

## 1. Visual Theme & Atmosphere

**A campus reading room, edited for the screen.**

LibTrack should feel like a contemporary library at dusk: warm paper, deep pine shelves, and a single rust-red index mark that tells you exactly where to look. The interface is calm and editorial, not corporate SaaS, not a neon dashboard. Generous negative space sits beside fine ruled borders, folio-style mono labels, and purposeful asymmetric composition.

- **Density:** 5 / 10 — balanced product UI with airy reading surfaces.
- **Variance:** 7 / 10 — asymmetric split screens and bento grids; nothing centered by default.
- **Motion:** 4 / 10 — restrained, tactile, fast; no gratuitous perpetual animation.
- **Brand personality:** scholarly, exact, warm, quietly confident.
- **Signature gesture:** fine horizontal rules paired with mono folio labels and a rust-red "due date" accent.

## 2. Color Palette & Roles

### Surfaces

- **Reading Paper** `#F3EFE5` — page canvas; never pure white.
- **Warm Surface** `#FFFDF8` — cards, forms, panels.
- **Pure Surface** `#FFFFFF` — inputs and elevated rows only.
- **Pine Night** `#10261F` — application sidebar and dark header surface.
- **Pine Soft** `#173F34` — secondary dark surfaces, selected sidebar hover.

### Text

- **Library Ink** `#12211B` — primary headings and body text on light surfaces.
- **Quiet Ink** `#53625A` — secondary body text, descriptions, table metadata. Minimum body muted text.
- **Pine Mist** `#E8EFE9` — primary text on dark pine surfaces.
- **Mist Muted** `#B7C8BF` — secondary text on dark pine surfaces.

### Accent and semantic colors

- **Burnt Sienna** `#B44A28` — the single high-energy accent: primary CTA, active state, focus ring, key highlight.
- **Sienna Deep** `#93381D` — CTA hover/pressed.
- **Ochre Thread** `#C9912E` — small highlights, due-date markers, chart secondary.
- **Success Pine** `#1D5C43` on **Sage Wash** `#DDEBE2` — active/available/paid states.
- **Warning Ochre** `#8A5A0A` on **Parchment Amber** `#F6EAD2` — due soon/pending states.
- **Danger Oxblood** `#9E3434` on **Rose Paper** `#F6E2DF` — overdue/suspended/error states.
- **Quiet Border** `#DED7C8` — default hairline border.
- **Strong Border** `#C7BFAE` — emphasized controls/dividers.

### Color rules

- Use **one** accent hue: Burnt Sienna. No purple, indigo, electric blue, neon, or multi-stop rainbow gradients.
- Every status must include a text label and a shape/dot/icon cue — never color alone.
- No pure black `#000000`; use Library Ink.
- No neon outer glows; shadows are warm and diffused only.

## 3. Typography Rules

Dashboard and product surfaces use **sans-serif pairings only**.

- **Display / Headlines:** **Epilogue** — 700/800 weights, tight tracking (`-0.035em`), compact line height (`1.05`–`1.15`). Use large jumps in scale instead of decorative effects.
- **Body / UI:** **Geist** — 400/500/600 weights; line height `1.5`–`1.65`; body measure 55–70ch.
- **Labels / Data / IDs:** **JetBrains Mono** — 500/600; uppercase labels at `11px`–`12px`, letter spacing `0.08em`. Use for membership numbers, barcodes, dates, UUID fragments, table headers, and small folio captions.
- **Scale:**
  - Display XL: `clamp(3.5rem, 8vw, 7rem)` — landing only.
  - Page title: `2rem`–`2.5rem` — Epilogue 700.
  - Section title: `1.125rem`–`1.375rem` — Epilogue 700.
  - Body: `0.9375rem`–`1rem` — Geist 400.
  - Small / meta: `0.75rem`–`0.8125rem` — Geist 500 or JetBrains Mono.

**Banned fonts:** Inter, Roboto, Arial, system-ui as the visible brand voice, Times New Roman, Georgia, Garamond, Palatino, and generic serif fonts.

## 4. Layout & Composition

- Page canvas: Reading Paper `#F3EFE5`; content always inside a max-width `1440px` frame, with a `1280px` working inner width.
- App shell: `248px` pine sidebar on desktop; `64px` top bar; content gutters `24px` mobile, `32px` tablet, `48px` desktop.
- **Landing hero:** 7/5 asymmetric split — left editorial headline and one primary CTA; right composed "catalog card" visual with a book-spine grid and a real seeded loan card. Centered hero is banned.
- **Dashboard:** 12-column bento layout with varied spans (`7/5`, `8/4`, `6/6`), not three equal cards. Stats use actual seeded values only; missing data shows `—`, never invented percentages.
- **Tables / catalog / loans:** Ledger-like horizontal rows with hairline rules and mono metadata, not generic floating card grids. The first column carries the object identity; the last column carries one clear action.
- **Forms:** Label above input, helper text below when useful; single-column on mobile, two-column max on desktop. No floating labels.
- **Mobile:** All multi-column layouts collapse to one column below `768px`. Touch targets minimum `44px`. No horizontal scroll at `320px`.
- **Spacing scale:** 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px.
- **Radius:** 8px controls/cards (Stitch roundness: ROUND_EIGHT); status pills full-round. No 30px+ pill cards.
- **Borders over shadows:** default cards use `1px` Quiet Border and at most a warm diffused `0 10px 28px rgba(18,33,27,0.06)`.

## 5. Component Stylings

- **Buttons:** Primary Burnt Sienna fill with Warm Surface text; secondary transparent/pine outline; destructive oxblood. Active state translates `translateY(1px)` with a slight darken; no glow. Focus-visible ring: `3px solid rgba(180,74,40,0.35)` with 2px offset.
- **Cards / Panels:** Warm Surface, 1px Quiet Border, 8px radius. Header row can use a small mono folio label. Do not nest cards inside cards.
- **Inputs / Selects:** Warm/Pure surface, 1px Strong Border, 8px radius, label above in 12px Geist 600; focus border Burnt Sienna; error text below in Danger Oxblood. Touch target 44px.
- **Status badges:** Capsule pill with a 6px status dot + text label; Sage for ACTIVE/AVAILABLE/PAID/SENT; Parchment Amber for PENDING/CHECKED_OUT/READY/RENEWED; Rose Paper for OVERDUE/SUSPENDED/EXPIRED/LOST/DAMAGED/FAILED.
- **Sidebar:** Pine Night `#10261F`; active item = Burnt Sienna fill or warm white text with rust left rail; inactive = Pine Mist at 70%; section labels in JetBrains Mono.
- **Tables:** Header row `11px` JetBrains Mono uppercase, Quiet Ink; rows separated by 1px Quiet Border; hover tint `#F8F4EB`.
- **Empty states:** Composed illustration/typographic motif using a shelf rule, oversized muted mono glyph, and one action; not just "No data".
- **Loaders:** Skeleton blocks matching exact layout dimensions with a slow warm shimmer; no generic circular spinner.
- **Alerts:** Left 3px semantic bar + tinted paper background + plain-language title and one suggested action.

## 6. Motion & Interaction

- Default interaction transition: `160ms–220ms cubic-bezier(0.22, 1, 0.36, 1)`.
- Page/section entrance: subtle opacity + `translateY(8px)` stagger; no long cinematic delays.
- Hover: border/tint shift and `1px` lift max; no scale transforms that move layout, no glow.
- Active controls: tactile `translateY(1px)`.
- One ambient detail allowed: a soft slow pulse on the unread-notification dot only when unread > 0.
- Respect `prefers-reduced-motion: reduce`; remove non-essential transforms and shimmer.
- Animate only `transform`, `opacity`, and color; never animate width/height/top/left.

## 7. Page Recaps

### 1. Landing
Asymmetric editorial hero; left: product name, headline "Read beyond the shelf.", short description, one primary "Sign in" CTA plus quiet text link to "Create account"; right: composed library-catalog card with book-spine blocks and an ACTIVE/CHECKED_OUT due-date stamp using real synthetic seed content. Below: a 2-column zig-zag of capability editorial blocks (not 3 equal cards), then a slim footer. No stock photos, no fake metrics.

### 2. Login
Split-screen 5/7: left Pine Night brand panel with oversized "LibTrack" wordmark, a fine shelf-rule pattern, and a short library statement; right Warm Surface form with Email, Password, primary "Sign in" button, and a compact demo-account chooser styled as a catalog slip. No centered lone card on a blank page.

### 3. Register
Same split-screen language reversed or shifted; left small brand mark + membership pitch, right form with Full name, Email, Password, helper copy about synthetic demo data, primary "Create account", quiet link to Sign in.

### 4. Dashboard (LIBRARIAN / ADMIN)
Pine sidebar + Warm top bar ("libtrack-web", role pill, user avatar/initials). Content: page header, 12-col bento with Catalog, Patrons, Loans, Fines panels using the real seeded counts (4 books, 7 copies, 2 patrons, 1 overdue loan, 1 pending fine, 20 ETB collected), plus a "Today at the desk" action strip and a recent-loans mini ledger. No fake charts or invented percentages.

### 5. Catalog & Copies
Search field + category filter + "Available only" toggle in one ruled toolbar. Ledger-style results: mono barcode/shelf code, book title in Epilogue, author/category in Quiet Ink, status pill per copy. Staff actions: "+ Add book" and "+ Add copy" in a right-side detail panel or split panel, not a modal maze. Show real seeded titles.

### 6. Patrons / My Membership
Dual-purpose page design system: staff state = search/filter ledger of patrons with membership number, status pill, eligibility action, and create-patron form; patron state = single warm membership card with membership number, status, expiry, and a quiet note that staff verify borrowing eligibility. Show Selamawit Bekele (ACTIVE, overdue borrower) and Abebe Kebede (ACTIVE, eligible).

### 7. Circulation & Holds
Two-pane ledger: left "Borrow copy" compact form (Patron, Copy, Due days); right "Create reservation" compact form (Patron, Book). Below: loans ledger rows with due date, status pill, Return / Renew actions; reservations strip with Mark ready / Cancel. Show the real synthetic due dates and statuses.

### 8. Fines & Payments
Fines ledger with amount, reason, assessed date, status pill. Pending fine row has "Pay sandbox" action; staff also sees "Waive". A compact sandbox-payment note ("Mock provider — no real money") in mono caption. Pending 60 ETB overdue fine and paid 20 ETB sample are grounded in seed data. Include a minimal payment confirmation state.

### 9. Notifications
Single-column centered reading list inside the app shell: each notification is a paper row with an unread rust dot/rail, type mono label, subject in Epilogue, body in Geist, timestamp in mono; Mark read action at right. Show welcome and overdue notification samples from seed.

### 10. Reports
Overview 4-up bento but varied widths; filters (Patron ID, Loan status, Fine status) in a ruled bar; export buttons for overview/loans/fines CSV (mono labels); loan report ledger and fine report ledger with real seed values. No charts until CR-002; clean tables and export states.

### 11. Admin Users & Roles
Ledger of user accounts with role pill (ADMIN, LIBRARIAN, PATRON), active state, email in mono, and inline role/active selectors. Quiet warning note that admins cannot deactivate or demote their own account. Show Addis Admin, Liya Librarian, Selamawit Bekele, Abebe Kebede.

## 8. Anti-Patterns (Banned)

- No emojis as UI icons. Use Lucide icons or SVG assets only.
- No Inter, Roboto, Arial, or generic serif fonts.
- No pure black or pure white page backgrounds.
- No purple/indigo/electric-blue/neon gradients or outer glows.
- No glassmorphism, blur orbs, or glowing border cards.
- No centered hero on the landing page.
- No row of 3 equal feature cards; use asymmetric bento or 2-col zig-zag.
- No invented metrics, percentages, uptime stats, or "99.9%" filler.
- No fake system/status sections; only real seeded values or `—`.
- No generic names ("John Doe", "Acme", "Nexus").
- No filler copy ("Scroll to explore", "Swipe down", "Elevate", "Seamless", "Unleash", "Next-Gen", "Unlock").
- No overlapping elements or absolute-positioned text collisions.
- No `h-screen`; use `min-h-dvh`.
- No tiny body text below 14px; no low-contrast grey body copy.
- No placeholder Unsplash links; use composed CSS/SVG motifs or real local assets.
- No disabled color-only status; always include text + dot/icon.

## 9. Accessibility & Quality Bar

- WCAG AA contrast: body text 4.5:1+, large text and icons 3:1+.
- Every input has a visible label; errors are inline and announced.
- Keyboard focus visible on every interactive element.
- 44px minimum touch targets; layout reflows from 320px to 1440px without horizontal scroll.
- Reduced-motion alternatives for all motion.
- Use real seeded content for all numbers and examples.

## 10. Figma / Stitch Assets & Brand Implementation

- **Figma project (Section 3 design tool):** <https://www.figma.com/design/kQF7n21bLnrebAfWH6Wlxy/Library-Managment-System?node-id=2-4165&t=obAw6zy1UDcKlKQQ-1>
- **Google Stitch project (additional design tool):** `projects/6467981195359269486`, design system `assets/df9106b0614841568d8341bec4672070` (15 screens, `docs/design/UI_Mockups.pdf`).
- **Logo:** the Figma/Stitch direction (dark tall spine, pine mid spine, tilted rust spine over a shelf rule + Epilogue wordmark) is implemented as code component `src/apps/web/src/components/BrandLogo.tsx` with dark/light tones for paper and Pine Night surfaces; reused consistently on the sidebar, landing, sign-in and registration pages with no bitmap logo.
- **Shelf artwork:** the code-only `src/apps/web/src/components/BookshelfArt.tsx` component reuses the Create Account screen's book-spine composition and shelf rule; it is shared across the landing hero card, sign-in left panel, and registration right panel with no image assets.
- **Payment provider direction:** the reusable `@libtrack/payment-adapter` workspace package (`src/packages/payment-adapter`) owns the provider-neutral `PaymentGateway` interface; **Stripe test-mode** (`StripePaymentGateway`) is an opt-in sandbox provider (`PAYMENT_PROVIDER=stripe`, `sk_test_...` only; live keys refused) with `MockPaymentGateway` as the offline default. `fine-service` injects the adapter through the shared `PAYMENT_GATEWAY` token. No real charges or live keys are used.
