# KeyStack Audit & Feature Roadmap Plan

## 1. Fixes Completed in This Pass

- **Admin seeding & database warnings**: Added automatic idempotent bootstrap seeding in `src/lib/auth/seed-bootstrap.ts` wired through `src/instrumentation.ts`, `/login`, and `/register` so fresh databases receive an admin user and `InstanceSetting` row on startup without manual CLI intervention. Updated `prisma/seed.ts` to look up users by email or username so env changes do not collide on unique constraints, added `"seed": "prisma db seed"` to `package.json`, and normalized `sslmode=require` to `sslmode=verify-full` in `src/lib/dbClient/prisma.ts` and `prisma/seed.ts` to eliminate `pg-connection-string` SSR warnings.
- **Responsive layout & alignment**: Fixed mobile top header overflow at `390px` in `PublicHeader.tsx`, made `DashboardTopbar.tsx` display context-aware section titles, fixed `CardContent` `flex-col` overrides in `FilesClient.tsx` and `ProfileClient.tsx`, fixed the squeezed SHA-256 digest input in `SecurityClient.tsx`, aligned inline submit button heights across forms, and added full Step 1 validation plus `onInvalid` feedback in `CreateAppWizard.tsx`.
- **Consistent shadcn UI controls**: Replaced all native `<select>` elements with `@base-ui/react/select` components using `items` label maps across admin and app pages, and replaced all `window.prompt()` calls with validated shadcn `Dialog` modals in `AdminUsersClient.tsx` and `EndUsersClient.tsx`.
- **UI completeness & visual polish**: Exposed `casing` in `LicensesClient.tsx`, `durationUnit` in `EndUsersClient.tsx`, `antiReplayWindowSec` and locked Ed25519 feedback in `AppSettingsClient.tsx`, `payloadJson` and disabled banner in `FeatureFlagsClient.tsx`, `defaultHeadersJson` and outbound active toggle in `WebhooksClient.tsx`, normalized `Localhost` and User-Agent summaries in `SecuritySettingsClient.tsx`, unified avatar initials via `getInitials()`, fixed `SecretField.tsx` dot truncation, stabilized `NumberTicker.tsx` initial rendering, and enriched landing `BentoGrid` cards.
- **Webhook SSRF guard & IP rules**: Added pure-JS IPv4/IPv6/CIDR parsing and matching in `src/lib/utils/ip.ts`, validated webhook URLs at create time, and routed runtime webhook fetches through `src/lib/security/ssrf.ts` (`safeWebhookFetch`) with DNS resolution, validated IP pinning, manual redirect re-validation, and blocks for private, loopback, link-local, metadata, and reserved ranges. Local testing requires the explicit `KEYSTACK_ALLOW_PRIVATE_WEBHOOKS=1` opt-in. Also normalized blacklist entries, fixed IPv4/IPv6/CIDR whitelist matching, enforced `hwidLockEnabled` on login/license/register, and hardened anti-replay with server-side timestamp/nonce consumption plus Ed25519 request/response signatures.
- **License resume & local client**: Fixed paused bound license resume in `src/server/actions/licensing.ts` and `/api/1.3/license` so resuming restores `used` (or `expired` if past expiry) instead of `unused`, with legacy status repair. Added `scripts/keystack-client.ps1` and `scripts/keystack-client.cmd` covering all 13 `/api/1.3/*` endpoints with machine HWID, authenticated session storage under `%LOCALAPPDATA%\KeyStack\session.json`, `.lic` export, and `-Json` output for PowerShell 5.1 and 7.

---

## 2. Current Feature Status Audit

### Working Features

- **Authentication & Identity**: Email or username + Argon2id password login, Better Auth sessions, TOTP 2FA with backup codes, WebAuthn Passkeys, active session revocation, immutable 9-digit UID, public `/u/[uid]` profile card with QR code, and automatic/CLI admin seeding.
- **Admin Governance**: Role-guarded `/admin` overview, user creation (bypasses disabled public registration), role switching (`admin` / `user`), password reset, ban/unban, app moderation & deletion, platform audit logs, instance settings (registration toggle & global retention), and manual retention cleanup.
- **Applications & Credentials**: 2-step Create Application wizard, AES-256-GCM encrypted app secrets, secret rotation, pause/resume toggle, per-app configuration, and deletion.
- **Client API (`/api/1.3`)**: All 13 JSON POST endpoints (`init`, `login`, `register`, `license`, `upgrade`, `check`, `var`, `file`, `webhook`, `log`, `logout`, `flags`, `offline-license`), OpenAPI 3.1 spec (`/api/openapi.json`), interactive playground (`/docs` and `/apps/[appId]/sdk`), 9-language starter snippets, and a local PowerShell/batch client (`scripts/keystack-client.ps1`, `scripts/keystack-client.cmd`) with authenticated session storage and machine HWID.
- **Licensing & Security Controls**: Custom mask bulk license generator, CSV/TXT export, purge unused, multi-tier subscriptions, end-user management, HWID reset, bulk subscription extension, live session monitoring & revocation, IP/HWID/username/country blacklists, IP/CIDR whitelists, SHA-256 binary hash allowlists, Ed25519 signing + anti-replay nonces, offline `.lic` export, global variables, feature flags with kill-switches, proxy & HMAC-signed outbound webhooks with SSRF protection (private, loopback, link-local, metadata, and reserved target blocking plus redirect re-validation), 7-day activity charts, and `/api/cron/cleanup`.

### Partially Implemented or Blocked by Configuration

- **Backblaze B2 Storage (`Files (B2)` & Avatars)**: Code paths for sharp WebP avatar uploads (`/api/storage/avatar`) and direct presigned B2 file uploads (`/api/storage/files/*`) are implemented, but remain disabled in UI until `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, and bucket CORS rules are configured in `.env` and Backblaze.
- **End-User Variables (`EndUserVariable`)**: Supported in `POST /api/1.3/var` (`scope: "user"`), but there is no dashboard UI to inspect, create, edit, or delete per-user variables.
- **Multi-Device Floating Seats**: Backend tracks `EndUserDevice` records and enforces `maxSeats`, while the UI only shows seat counts and a full HWID wipe rather than listing or revoking individual devices.
- **HWID Reset Cooldown (`hwidResetCooldownHours`)**: Stored per app and tracked via `EndUser.hwidResetAt`, but not yet enforced because no self-service reset endpoint exists.
- **Table Search, Filtering & Pagination**: Admin and app tables currently load fixed `take: 150` or `200` rows without search, status filtering, or pagination.
- **Inline Editing**: Global variables, feature flags, and proxy webhooks support creation and deletion, but lack inline edit actions from table rows.

### Not Yet Implemented (From Feature Roadmap)

- **Customer Portal & Web Loader**: End-user facing portal for license redemption, HWID self-reset (with cooldown enforcement), password updates, and subscription-gated file downloads.
- **Client 2FA (TOTP) for End-Users**: TOTP verification inside `/api/1.3/login` for desktop/client users.
- **In-App Chatrooms (`POST /api/1.3/chat`)**: Channel messaging with cooldowns and user mute controls.
- **Resellers, Managers & Seller API**: Per-app collaborator roles (`Manager`, `Reseller`), license generation quotas, and automation Seller API keys.
- **Email Verification & Password Recovery**: Transactional email integration for forgot-password and optional email verification.

---

## 3. Recommended Roadmap for New Features

### Phase 1: Dashboard Ergonomics & Partial-Feature Completion

1. **Table Search, Filters & Pagination**: Add reusable search, status/type filter pills, and cursor or page pagination to Licenses, End Users, App Logs, Admin Users, Admin Apps, and Platform Audit Logs.
2. **End-User Variables & Device Seats Drawer**: Add a slide-over inspection drawer in `EndUsersClient` showing active subscriptions with expiry dates, bound `EndUserDevice` records with per-device revocation, and `EndUserVariable` CRUD.
3. **Inline Editing & License Details**: Add edit dialogs for `AppVariable`, `FeatureFlag`, and `ProxyWebhook`, plus license `note` and `expiresAt` columns in `LicensesClient`.
4. **Playground Auto-Session Chaining & Ed25519 Verification Snippets**: Automatically capture `sessionid` from `/api/1.3/init` inside `ApiDocsClient` to pre-fill follow-up requests, and add Ed25519 response signature & `.lic` verification snippets to `src/lib/sdk/templates.ts`.

### Phase 2: End-User Self-Service & Core Client Modules

1. **Customer Portal (`/portal/[ownerUid]/[appSlug]`)**: White-label portal where end-users authenticate with username/password or license key, view subscription status, self-reset HWID while enforcing `hwidResetCooldownHours`, manage multi-device seats, change passwords, and download allowed B2 files.
2. **Client End-User 2FA (TOTP)**: Optional per-app toggle adding `totpSecretEncrypted` to `EndUser`, setup/disable API endpoints, and `totpCode` verification on `/api/1.3/login`.
3. **In-App Chatrooms (`/api/1.3/chat`)**: Per-app chat channel model with configurable slow-mode cooldowns, message history retention, and dashboard moderation (mute/delete).

### Phase 3: Team Delegation, Seller Automation & Testing

1. **App Collaborators & Reseller System**: Per-app `AppMember` model (`manager` and `reseller` roles), reseller key-generation quotas/balances, and dedicated `/api/seller/v1/*` API keys for Discord/Telegram bots and storefronts.
2. **Transactional Email & Forgot Password**: Optional SMTP or Resend adapter in `serverEnv` enabling Better Auth password-reset emails and optional email verification without breaking zero-config self-hosting.
3. **Automated API & E2E Test Suite**: Add automated integration tests covering `/api/1.3/*` auth, HWID/seats, anti-replay nonces, offline `.lic` verification, and admin/app server actions.
