# KeyStack — Complete Feature List & Architecture Plan

> **One stack to license, auth, and protect.**
> A 100% free, open-source, self-hosted software licensing and authentication platform built with Next.js — designed as a modern, developer-first alternative to KeyAuth.

---

## 1. Core Philosophy & Constraints
- **100% Free & Open-Source (MIT License):** Strictly no payment gateways, billing modules, or paid tiers.
- **Self-Hostable:** Works seamlessly on VPS/Docker, Vercel, Coolify, or local servers.
- **Free-Tier Optimized:** Engineered to run smoothly on **Neon PostgreSQL (Free Tier)** and **Backblaze B2 (Free Tier, `EU Central`)** without requiring paid Redis clusters.
- **Per-App Modularity:** All core KeyAuth features are built-in by default; advanced features (Ed25519 signing, Offline Licenses, Multi-Device Seats, etc.) are optional per-application toggles configured during app creation.

---

## 2. Tech Stack & Mandatory Libraries
All packages must be configured strictly according to their **official documentation** and recommended route/folder structures:

- **Framework:** Next.js (App Router, TypeScript)
- **Authentication & Hashing:** `better-auth` + `argon2` (Argon2id for both dashboard admins and software end-users)
- **Database:** Neon PostgreSQL (Free Tier) + ORM (Prisma or Drizzle — confirmed during planning)
- **Object Storage:** Backblaze B2 (S3-compatible API) for user profile pictures and protected application files
- **State Management:** `zustand` (global client state, active app context, UI state)
- **UI & Styling:** Tailwind CSS + **Magic UI** (and shadcn/ui primitives where needed)
- **Forms & Validation:** `react-hook-form` + `zod` (`@hookform/resolvers`)
- **Date & Time:** `date-fns` (all timestamps, license durations, expiry calculations, relative times, and audit log formatting)
- **File Picking:** `use-file-picker` (device file/image/folder selection for profile avatars and protected app file uploads)
- **Caching:** Browser in-memory caching for dashboard data + lightweight server-side in-memory LRU cache / PostgreSQL fallback for `/api/1.3` requests (no Redis required)

---

## 3. Application Creation Flow (Create Application Wizard)

### Step 1: Core Credentials Generation
When a developer creates a new application, KeyStack generates:
1. **Application Name** (Unique per owner)
2. **Owner ID / Admin ID**
3. **Application Secret Key** (Cryptographically secure 64-char secret, encrypted at rest, rotatable)
4. **Versioned API Endpoint** (e.g., `https://<your-domain>/api/1.3`)

### Step 2: Optional Per-App Feature Toggles
During app creation (and editable later in App Settings), the developer chooses which advanced modules to enable (`ON` / `OFF`):
- **Ed25519 Asymmetric Signatures & Anti-Replay:** Generates an Ed25519 keypair per app; signs every API response and enforces `Timestamp + Nonce` validation.
- **Offline Licensing (`.lic`) & Grace Period:** Cryptographically signed offline license files and configurable offline grace windows (e.g., 24–72 hours).
- **Multi-Device / Floating Seats:** Override default 1-HWID lock to allow $N$ concurrent devices per license with self-service device deactivation.
- **Binary Hash Verification (SHA-256):** Reject logins from modified/cracked client binaries.
- **Remote Feature Flags & Kill-Switch:** Dynamically toggle client features or lock outdated builds remotely.
- **Outbound Event Webhooks:** Signed event-driven webhooks (`license.activated`, `hwid.mismatch`, `user.banned`) with retries.
- **Client 2FA (TOTP):** Require/allow TOTP 2FA for end-users logging into desktop/client software.
- **In-App Chatrooms:** Built-in chat channels with cooldowns and mute controls.
- **Customer Portal & Web Loader:** End-user web portal for HWID resets, password changes, and file downloads.

---

## 4. Core Feature Modules

### Module 1: Dashboard Auth, Profile & Instance Settings (`Better Auth` + `Argon2`)
- Email/password sign-up & sign-in hashed with **Argon2id**.
- Email verification, password reset, TOTP 2FA, Passkey/WebAuthn, and active browser session management.
- Profile management with avatar selection via `use-file-picker` and direct upload to **Backblaze B2**.
- Self-host instance settings (e.g., Public Registration vs. Single-Admin/Invite-Only mode).

### Module 2: Versioned Client API (`/api/1.3`)
Clean, KeyAuth-familiar JSON REST endpoints:
- `POST /api/1.3/init` — Initialize session with `name`, `ownerid`, `secret`, `ver`.
- `POST /api/1.3/login` — Authenticate via username, Argon2id password, and HWID.
- `POST /api/1.3/register` — Register end-user using a valid license key.
- `POST /api/1.3/license` — One-step license-key-only authentication.
- `POST /api/1.3/upgrade` — Redeem a new key to extend expiry or upgrade subscription tier.
- `POST /api/1.3/check` — Real-time session heartbeat & ban/pause verification.
- `POST /api/1.3/var` — Fetch global variables or read/write user variables.
- `POST /api/1.3/file` — Retrieve short-lived Backblaze B2 pre-signed download URLs for authorized tiers.
- `POST /api/1.3/webhook` — Execute server-side proxied webhooks without exposing secrets in client binaries.
- `POST /api/1.3/chat` — Send/receive in-app chat messages (if enabled).
- `POST /api/1.3/log` — Push custom client telemetry/events to the dashboard.
- `POST /api/1.3/logout` — Terminate active session.

### Module 3: License & Subscription Engine
- Custom license masks (e.g., `KSTK-****-****-****`), casing/charset options, bulk generation, and CSV/TXT export.
- Flexible durations powered by `date-fns` (seconds, minutes, hours, days, weeks, months, years, lifetime).
- Status tracking (`Unused`, `Used`, `Expired`, `Banned`, `Paused`).
- Bulk actions: extend/compensate all active users, pause/unpause entire app or specific users, purge unused keys.
- Multi-tier Subscriptions (`Basic`, `Pro`, `VIP`, `Beta`) with multi-subscription support per user.
- HWID-locked free trials (prevents repeated trials on the same machine).

### Module 4: User, Session & Device Management
- Manual user creation, Argon2id password resets, ban/unban with custom reasons.
- Single-HWID lock with configurable reset cooldowns, or Multi-Device Seat management (if enabled).
- Live online session monitor with instant one-click session revocation.

### Module 5: Anti-Piracy & Security Controls
- Blacklists (IP, HWID, Username, Country Code) & IP Whitelists.
- App version enforcement with auto-update download URLs and custom error messages.
- Database-backed / LRU rate limiting and brute-force protection.
- Master key (`KEYSTACK_ENCRYPTION_KEY`) AES-256-GCM encryption for stored app secrets, Ed25519 private keys, and webhook URLs.

### Module 6: Server-Side App Toolkit
- **Global & User Variables:** Secure server-hosted key-value storage.
- **Protected File Hosting (Backblaze B2):** Upload files via `use-file-picker`, lock by subscription level, deliver via short-lived pre-signed URLs.
- **Server-Side Proxy Webhooks:** Hide Discord/API endpoints from reverse engineering.
- **Audit Logs & Analytics:** Searchable event logs formatted with `date-fns`, login/attack charts, and automatic log retention cleanup (7/14/30 days) to conserve Neon Free Tier storage.

### Module 7: Resellers, Managers & Seller API
- Role-based access (`Owner`, `Manager`, `Reseller`) with per-reseller license quotas and permissions.
- Dedicated **Seller API** & **Reseller API** for custom Discord/Telegram bots or external automation.
- Optional white-label **Customer Portal**.

### Module 8: Universal SDKs & Developer Experience
- Interactive OpenAPI/Swagger playground inside the dashboard to test `/api/1.3`.
- Auto-populated, copy-paste starter snippets and official SDK templates for **all major languages and frameworks**:
  - **Systems/Desktop:** C++, C# (.NET), Rust, Go, Java/Kotlin
  - **Scripting/Web/Mobile:** Python, TypeScript/JavaScript (Node.js, Bun, Electron, React Native), PHP, Lua
- One-click self-hosting setup (`Dockerfile`, `docker-compose.yml`, `.env.example`).