# playwright-cli cheat-sheet

Running record of UI element names, routes, form shapes, and flow gotchas discovered while testing with `playwright-cli`. Consult before scanning snapshots. Append new learnings as they are discovered.

## Routes

- `/` Public landing page (Magic UI hero, GridPattern, BorderBeam, NumberTicker, Marquee, BentoGrid).
- `/login` Email or username + password login, Passkey sign-in, and TOTP 2FA verification challenge. Redirects `admin` to `/admin` and `user` to `/dashboard`.
- `/register` Registration form gated by `InstanceSetting.publicRegistrationEnabled`.
- `/docs` Public OpenAPI 3.1 interactive Try-It Playground and 9-language SDK templates.
- `/u/[uid]` Public profile card (avatar, name, `@username`, immutable 9-digit `uid`, join date, QR code, copy link). Never exposes email or secrets.
- `/dashboard` User overview (full-width sidebar shell, KPI cards, 7-day Recharts chart, recent events).
- `/apps` Applications list with `CreateAppButton`.
- `/apps/new` 2-step Create Application Wizard (Core Settings + 6 optional per-app toggles).
- `/apps/[appId]/*` App overview, `licenses`, `subscriptions`, `users`, `sessions`, `security`, `variables`, `flags`, `files`, `webhooks`, `logs`, `sdk`, `settings`.
- `/profile` Edit name/username, Backblaze B2 avatar via `use-file-picker` + `sharp`, permanent UID QR card, change password requiring current password.
- `/settings` TOTP 2FA, WebAuthn Passkeys, active browser sessions.
- `/admin` Full-width Admin Overview (strictly `role === "admin"`, normal users redirected to `/dashboard`).
- `/admin/users`, `/admin/apps`, `/admin/audit-logs`, `/admin/settings`.

## UI element names

- `banner public-header`: brand link `KeyStack`, `API Docs`, `button Toggle theme`, `Login`/`Get Started` (or `Open Console` when signed in).
- Login form: `input#identifier`, `input#password`, `button[type=submit]`, `Sign in with Passkey`.
- Dashboard/Admin sidebar: `Workspace` (`Dashboard`, `Applications`), contextual app links when inside `/apps/[appId]/*`, `Admin Panel` (admin only: `Overview`, `Users`, `All Apps`, `Audit Logs`, `Instance Settings`), `Account` (`Profile`, `Security`), footer sign out button (`aria-label="Sign out"`).
- Topbar: `Toggle sidebar`, role badge (`Admin` or `User`), `button[aria-label="Toggle theme"]`.

## Flow gotchas

- `playwright-cli` browser session does not persist across separate shell invocations. Run open, login, navigation, screenshots, and close inside a single shell script call.
- Run `bunx playwright-cli open --headed <url>` and always clean up session data and `.playwright-cli/` artifacts after verification.
- In `shadcn` v4.24.1 (`base-vega`), generated files emit `import { cn } from "cn"`; rewrite to `import { cn } from "@/lib/utils"`.
- In `NumberTicker`, rendering `value` initially prevents `0` flicker on instant route screenshots right after login redirects.
- Backblaze B2 bucket (`keystack`) is Private, so avatars are served via `/api/storage/avatar/[uid]` instead of `S3_PUBLIC_URL`, and direct file uploads require CORS rules allowing `s3_put`, `s3_get`, `s3_head`.
- `next dev` rewrites the `nextjs-agent-rules` block at the top of `AGENTS.md`. Keep it committed with working changes.
