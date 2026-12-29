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

- `banner public-header`: brand link `KeyStack` using `BrandMark`, `API Docs` (`Docs` on mobile), custom sky/night SVG pill `button[aria-label="Toggle theme"]` (`ThemeToggle`), `Login` / `Get Started` (or `Open Console` / `Console` when signed in).
- Login form: `input#identifier`, `input#password`, `button[type=submit]`, `Sign in with Passkey`.
- Private mobile navigation: floating `nav[aria-label="Mobile quick navigation"]` (`Home`, `Apps`, raised circular `+` link to `/apps/new`, `Admin` or `Profile`, `Security`) visible below `md` breakpoint while desktop retains `DashboardSidebar`.
- Landing sections: `SolarGlobeCanvas` particle sphere hero + `How KeyStack Operates` 3-step timeline dock, `Marquee` SDK runtime matrix, `AxonTopologyStage` interactive 3D isometric module inspector (`Auth Core`, `Ed25519 Vault`, `Private B2 Vault`, `Edge Kill-Switch`, `Webhook Relay`), and Vireo glow `BentoCard` grid.
- Dashboard/Admin telemetry: `VireoStatCard` KPI grid, `ActivityChart` area chart with `3D` / `5D` / `7D` timeframe selector pills, and `LicenseDonutRing` allocation chart.
- Dashboard/Admin sidebar: `Workspace` (`Dashboard`, `Applications`), contextual app links when inside `/apps/[appId]/*`, `Admin Panel` (admin only: `Overview`, `Users`, `All Apps`, `Audit Logs`, `Instance Settings`), `Account` (`Profile`, `Security`), footer sign out button (`aria-label="Sign out"`).
- Topbar: `Toggle sidebar`, route-aware section label, role badge (`Admin` or `User`), `button[aria-label="Toggle theme"]`.
- Dialog modals: Admin `Reset Password` and `Ban`, End-User `Reset Pass` use shadcn `Dialog` instead of `window.prompt`.
- Security tabs: `Blacklist (N)`, `IP Whitelist (N)`, `SHA-256 Hashes (N)`, `Ed25519 Keys`. Each tab shows a count that updates after add/delete.
- End Users table columns: `Username`, `Subscriptions`, `HWID / Devices`, `Status`, `Last Login`, `Actions`. Bound rows show the HWID plus seat count like `HWID-ERIN-001 (1 seats)`; unbound rows show `Unbound`.
- Licenses bulk form fields in order: Subscription, Mask, `Amount (max 500)`, Charset, Casing, Duration, Unit, Seats, `Note` (placeholder `Optional batch note`), `HWID-locked free trial key` toggle, `Generate Keys` button.

## Flow gotchas

- `playwright-cli` package on npm is `@playwright/cli` (`npm install -g @playwright/cli@latest`), not deprecated `playwright-cli`.
- While the browser stays open, separate `playwright-cli` shell invocations reuse the same live page and signed-in state. Refs are full handles like `f20e195` (snapshot round prefix plus element number); take a fresh snapshot and use the full ref after navigation or refresh. Close the browser only after verification and clean up session data plus `.playwright-cli/` artifacts.
- Run `playwright-cli open --headed <url>` for visible verification. Use single-quoted PowerShell here-strings or single-quoted `-Pattern` arguments when filtering snapshots, so quotes in regexes do not break parsing.
- Security `SHA-256 Hashes` flow: fill `64-character SHA-256 hex digest` and `Build label (e.g. v1.0.0 win64)`, click `Add Hash`; the row and tab count appear after `router.refresh()`. Delete is an icon-only trash button per row and applies immediately without a confirmation dialog.
- Security `IP Whitelist` flow: single input placeholder `1.2.3.4 or 10.0.0.0/24`, `Note (optional)`, `Allow` button. `Blacklist` flow: type select, `Value to block`, `Reason (optional)`, `Block` button.
- End Users `Reset HWID` applies immediately with no confirmation dialog: a toast appears and the row switches to `Unbound` after refresh. `Reset Pass` opens a shadcn dialog, while `Pause` and `Ban` act inline.
- End Users and other app tables use icon-only trash buttons without accessible names; target them with `button` inside the row or via `eval` on row text.
- In `shadcn` v4.24.1 (`base-vega`), generated files emit `import { cn } from "cn"`; rewrite to `import { cn } from "@/lib/utils"`.
- In `@base-ui/react/select`, pass `items` map to `Select` so `SelectValue` renders human-readable labels when the popup is closed.
- In `src/components/shadcnui/card.tsx`, `CardContent` defaults to `flex flex-col`; horizontal layouts on `CardContent` must include `flex-row` or `sm:flex-row`. When a `sm:flex-row` `CardContent` holds multiple `Input` fields, give every input `flex-1`: a default `w-full` input takes 100% basis and squeezes an adjacent `flex-1` input down to its min width.
- In `NumberTicker`, defaulting `startValue` to `value` prevents `0` or mid-animation flicker on instant route screenshots right after login redirects.
- Backblaze B2 bucket (`keystack`) is Private, so avatars are served via `/api/storage/avatar/[uid]` instead of `S3_PUBLIC_URL`, and direct file uploads require CORS rules allowing `s3_put`, `s3_get`, `s3_head`.
- `next dev` rewrites the `nextjs-agent-rules` block at the top of `AGENTS.md`. Keep it committed with working changes.
- Theme-aware WebGL and SVG image components (`SolarGlobeCanvas`, `AxonTopologyStage`, `ThemedVaultBackdrop`) must gate client-only `resolvedTheme` switches behind `useHydrated()` (`src/hooks/useHydrated.ts`) so SSR HTML and initial client hydration always match with zero hydration errors.
- React 19 StrictMode runs `useEffect` twice in dev: session-gated preloaders (`CipherBootLoader`) must write `sessionStorage` only upon completion rather than at effect setup time.
- Global `overflow-x: clip; max-width: 100%;` on `html` and `body` keeps `Marquee` tracks from triggering horizontal scrollbars on `390x844` mobile viewports.
