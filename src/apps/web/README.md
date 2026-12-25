# @libtrack/web

Next.js (App Router) + React + TypeScript + Tailwind CSS v4 frontend. The UI follows the LibTrack Stitch design system in [`DESIGN.md`](../../../DESIGN.md) and [`docs/design/README.md`](../../../docs/design/README.md).

- `/` — landing page
- `/login` — sign in + clickable synthetic demo accounts
- `/register` — new patron registration
- `/dashboard` — role-aware dashboard (staff overview or patron account summary)
- `/catalog` — catalog search, copy availability, and staff catalog tools
- `/patrons` — staff patron management or patron "My Membership" view
- `/circulation` — staff loans/holds desk or patron hold request form
- `/fines` — staff fine assessment/waiver/sandbox payments or patron sandbox payment
- `/notifications` — event inbox with unread count and mark-read actions
- `/reports` — role-restricted overview, loan/fine reports, and CSV exports
- `/users` — admin-only users, roles, and active access controls
- `/api/*` — rewritten to the 7 backend services via `next.config.mjs`

Commands: `pnpm --filter @libtrack/web dev | build | typecheck | test`
