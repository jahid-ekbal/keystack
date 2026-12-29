<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/hero-banner-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/diagrams/hero-banner-light.svg" />
  <img alt="KeyStack Banner" src="docs/diagrams/hero-banner-dark.svg" width="100%" />
</picture>

<br />
<br />

[![GitHub Stars](https://img.shields.io/github/stars/jahid-ekbal/keystack?style=for-the-badge&color=d4ef65&labelColor=0f120c)](https://github.com/jahid-ekbal/keystack/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/jahid-ekbal/keystack?style=for-the-badge&color=f5b83d&labelColor=0f120c)](https://github.com/jahid-ekbal/keystack/network/members)
[![Open Issues](https://img.shields.io/github/issues/jahid-ekbal/keystack?style=for-the-badge&color=3ddc84&labelColor=0f120c)](https://github.com/jahid-ekbal/keystack/issues)
[![Contributors](https://img.shields.io/github/contributors/jahid-ekbal/keystack?style=for-the-badge&color=d4ef65&labelColor=0f120c)](https://github.com/jahid-ekbal/keystack/graphs/contributors)
[![MIT License](https://img.shields.io/github/license/jahid-ekbal/keystack?style=for-the-badge&color=91a83b&labelColor=0f120c)](LICENSE)
[![Repo Views](https://komarev.com/ghpvc/?username=jahid-ekbal-keystack&label=VIEWS&style=for-the-badge&color=d4ef65&labelColor=0f120c)](https://github.com/jahid-ekbal/keystack)

<br />

**One stack to license, auth, and protect your software.**

A 100% free, open-source (MIT), self-hosted software licensing and authentication platform engineered with Next.js 16, React 19, PostgreSQL, Prisma 7, Better Auth, Argon2id, Ed25519 asymmetric cryptography, Backblaze B2, and interactive Three.js 3D topology.

[Architecture Diagrams](#sequential-animated-architecture-diagrams) · [UI Showcase](#interface-showcase) · [API v1.3 Endpoints](#versioned-client-api-api13) · [Self-Hosting Guide](#quick-start-self-hosting) · [Contributing](#contributing)

</div>

---

## Core Tech Stack

<div align="center">

![Next.js 16](https://img.shields.io/badge/Next.js_16-070806?style=flat-square&logo=nextdotjs&logoColor=d4ef65)
![React 19](https://img.shields.io/badge/React_19-070806?style=flat-square&logo=react&logoColor=d4ef65)
![TypeScript 5.9](https://img.shields.io/badge/TypeScript_5.9-070806?style=flat-square&logo=typescript&logoColor=f5b83d)
![Prisma 7](https://img.shields.io/badge/Prisma_7-070806?style=flat-square&logo=prisma&logoColor=d4ef65)
![PostgreSQL](https://img.shields.io/badge/Neon_PostgreSQL-070806?style=flat-square&logo=postgresql&logoColor=3ddc84)
![Better Auth](https://img.shields.io/badge/Better_Auth_+_Argon2id-070806?style=flat-square&logo=shield&logoColor=d4ef65)
![Three.js](https://img.shields.io/badge/Three.js_+_R3F-070806?style=flat-square&logo=threedotjs&logoColor=f5b83d)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS_v4-070806?style=flat-square&logo=tailwindcss&logoColor=3ddc84)
![Backblaze B2](https://img.shields.io/badge/Backblaze_B2_S3-070806?style=flat-square&logo=amazons3&logoColor=f5b83d)
![Zod v4](https://img.shields.io/badge/Zod_v4-070806?style=flat-square&logo=zod&logoColor=d4ef65)

</div>

KeyStack gives desktop, game, SaaS, and CLI developers complete ownership over authentication, license keys, hardware-ID bindings, encrypted variables, feature kill-switches, and private binary distribution without recurring SaaS subscriptions or third-party lock-in.

---

## Interface Showcase

All interfaces dynamically adapt across obsidian dark mode and botanical paper light mode, backed by a real-time WebGL particle sphere, interactive 3D architecture inspector, and responsive mobile navigation.

### Adaptive Dark & Light Theme (Automatically Matches Your GitHub Theme)

<table>
  <tr>
    <td width="50%" align="center">
      <b>Hero Workspace (Dark & Light)</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/hero-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/hero-light.png" />
        <img alt="KeyStack Hero Workspace" src="docs/screenshots/hero-dark.png" />
      </picture>
    </td>
    <td width="50%" align="center">
      <b>Live 3D Axon Topology Stage</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/axon-3d-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/axon-3d-light.png" />
        <img alt="KeyStack Live 3D Topology" src="docs/screenshots/axon-3d-dark.png" />
      </picture>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Admin Governance Console</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/admin-overview-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/admin-overview-light.png" />
        <img alt="KeyStack Admin Console" src="docs/screenshots/admin-overview-dark.png" />
      </picture>
    </td>
    <td width="50%" align="center">
      <b>Vault Sign-In & Passkey Flow</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/auth-login-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/auth-login-light.png" />
        <img alt="KeyStack Vault Login" src="docs/screenshots/auth-login-dark.png" />
      </picture>
    </td>
  </tr>
</table>

### Developer Tools, Modular Cards & Responsive Mobile Navigation

<table>
  <tr>
    <td width="38%" align="center">
      <b>Security Primitives Matrix</b><br /><br />
      <img alt="Security Primitives Grid" src="docs/screenshots/bento-features-dark.png" />
    </td>
    <td width="38%" align="center">
      <b>Interactive API Playground &amp; 9 SDKs</b><br /><br />
      <img alt="Interactive OpenAPI Playground" src="docs/screenshots/api-docs-playground.png" />
    </td>
    <td width="24%" align="center">
      <b>Mobile Console Dock</b><br /><br />
      <img alt="Mobile Floating Bottom Bar" src="docs/screenshots/dashboard-mobile.png" width="220" />
    </td>
  </tr>
</table>

<details>
  <summary>View explicit Light Mode screenshots side-by-side</summary>
  <br />
  <table>
    <tr>
      <td width="33%"><img alt="Hero Light Mode" src="docs/screenshots/hero-light.png" /></td>
      <td width="33%"><img alt="Axon 3D Light Mode" src="docs/screenshots/axon-3d-light.png" /></td>
      <td width="33%"><img alt="Admin Overview Light Mode" src="docs/screenshots/admin-overview-light.png" /></td>
    </tr>
  </table>
</details>

---

## Sequential Animated Architecture Diagrams

Every animated vector diagram below renders in pure SVG with stepped CSS `@keyframes` sequences and automatically switches between Dark Mode and Light Mode palettes on GitHub.

### 1. Full-Stack System Architecture (Client Edge to Data Layer)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/system-overview-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/diagrams/system-overview-light.svg" />
  <img alt="KeyStack System Architecture Sequential Diagram" src="docs/diagrams/system-overview-dark.svg" width="100%" />
</picture>

- **Layer 01 (Clients & UI)**: Native/desktop binaries across 9 SDK runtimes plus the responsive Next.js 16 console and OpenAPI 3.1 interactive playground.
- **Layer 02 (Next.js App Server)**: Stateless `/api/1.3` verification pipeline paired with `lru-cache` (30s app lookup TTL), Better Auth, Argon2id, and SSRF-pinned webhook egress.
- **Layer 03 (Data & Storage)**: Neon PostgreSQL with Prisma 7 (`@prisma/adapter-pg`), AES-256-GCM encrypted secrets at rest, and private Backblaze B2 S3 storage.

### 2. Versioned `/api/1.3` Security & Anti-Replay Handshake

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/pipeline-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/diagrams/pipeline-light.svg" />
  <img alt="KeyStack API v1.3 Handshake Sequence Diagram" src="docs/diagrams/pipeline-dark.svg" width="100%" />
</picture>

1. **Step 01 (Client SDK Request)**: Sends JSON POST body (`name`, `ownerid`, `secret`, optional `ver` and `hash`) with optional `X-Timestamp`, `X-Nonce`, and `X-Signature` headers.
2. **Step 02 (Rate & Secret Guard)**: Enforces 120 req / 60s IP rate limit, resolves application via 30s in-memory LRU cache, and verifies secret hash in constant time.
3. **Step 03 (Policy & Binary Gate)**: Validates timestamp window, consumes DB-locked anti-replay nonce, checks IP whitelist/blacklist and country bans, validates client version, and verifies binary SHA-256 allowlist.
4. **Step 04 (Signed Response)**: Mints or validates session token, signs JSON payload with the app's Ed25519 private key, records `AppAuditLog`, and asynchronously triggers signed outbound webhooks.

### 3. Dashboard Authentication, TOTP 2FA, Passkeys & Owner UID Engine

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/auth-identity-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/diagrams/auth-identity-light.svg" />
  <img alt="Dashboard Auth and Immutable UID Flow Diagram" src="docs/diagrams/auth-identity-dark.svg" width="100%" />
</picture>

- Dashboard accounts authenticate via email/username plus OWASP-tuned **Argon2id** (`19 MiB` memory cost) or **WebAuthn Passkeys**, guarded by TOTP 2FA with brute-force lockout counters.
- Each account receives a permanent random 9-digit **Owner UID** (`[0-9]{9}`) powering `/u/[uid]` shareable public identity QR cards and private `/api/storage/avatar/[uid]` proxies.

### 4. License Lifecycle, HWID Floating Seats & Offline `.lic` Engine

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/license-engine-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/diagrams/license-engine-light.svg" />
  <img alt="License Lifecycle and Offline .lic Sequence Diagram" src="docs/diagrams/license-engine-dark.svg" width="100%" />
</picture>

- Mint up to 500 keys per batch with custom masks (`KSTK-****-****-****`), flexible durations (`seconds` through `lifetime`), free-trial HWID guards, and instant CSV/TXT exports.
- Enforce single-machine HWID lock or **Multi-Device Floating Seats** (`maxSeats = N`), plus **Ed25519 signed offline `.lic` bundles (`keystack-lic-v1`)** with configurable grace hours for air-gapped clients.

### 5. Private Backblaze B2 Vault & SSRF-Guarded Webhook Relay

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/storage-webhook-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/diagrams/storage-webhook-light.svg" />
  <img alt="Private B2 Storage and SSRF Webhook Diagram" src="docs/diagrams/storage-webhook-dark.svg" width="100%" />
</picture>

- Protected binaries stay inside a private S3-compatible Backblaze B2 bucket and are exposed only as short-lived 120s presigned download URLs after verifying subscription tiers.
- Proxy webhooks and outbound event hooks decrypt target URLs from AES-256-GCM storage, block private/loopback/metadata IPs via DNS-pinned egress (`safeWebhookFetch`), sign payloads with `X-KeyStack-Signature` (`HMAC-SHA256`), and retry failed deliveries automatically.

---

## Modular Per-Application Features

Enable only what each software product needs inside the **Create Application Wizard** (`/apps/new`) or later under **App Settings**:

| Module | Default State | Capability |
| --- | --- | --- |
| **Core `/api/1.3` Engine** | Always ON | Sessions, end-users, subscriptions, license masks, variables, logs, blacklists |
| **Ed25519 + Anti-Replay** | Toggleable | Per-app Ed25519 keypair response signing plus `X-Timestamp` + DB-locked `X-Nonce` checks |
| **Offline `.lic` Licensing** | Toggleable | Asymmetric signed offline `keystack-lic-v1` bundles with configurable grace window |
| **Multi-Device Floating Seats** | Toggleable | Allow `N` concurrent hardware devices per license instead of single-HWID locking |
| **SHA-256 Binary Verification** | Toggleable | Reject logins and downloads from unauthorized or modified client executables |
| **Feature Flags & Kill-Switch** | Toggleable | Toggle named runtime flags or trigger instant remote app kill-switches via `/flags` |
| **Outbound Event Webhooks** | Toggleable | Asynchronous HMAC-SHA256 event dispatches with retry counters and delivery logs |

---

## Versioned Client API (`/api/1.3`)

Every endpoint accepts `application/json` `POST` payloads and exposes live interactive testing at `/docs` and OpenAPI 3.1 JSON at `/api/openapi.json`.

| Endpoint | Purpose | Required Session |
| --- | --- | --- |
| `POST /api/1.3/init` | Initialize application handshake and check version / pause status | No (creates unvalidated session) |
| `POST /api/1.3/login` | Authenticate end-user with Argon2id password and bind HWID / seat | Session ID |
| `POST /api/1.3/register` | Register new end-user account using an unused license key | Session ID |
| `POST /api/1.3/license` | Single-step key-only redemption and HWID activation | Session ID |
| `POST /api/1.3/upgrade` | Redeem a key to extend expiry or upgrade subscription tier | Validated Session |
| `POST /api/1.3/check` | Real-time heartbeat verifying active session, pause, ban, and expiry | Session ID |
| `POST /api/1.3/var` | Read global app variables or read/write per-user key-value storage | Session / Validated |
| `POST /api/1.3/file` | Issue 120s Backblaze B2 presigned download URL for unlocked tiers | Validated Session |
| `POST /api/1.3/webhook` | Execute server-side SSRF-protected proxy webhooks without leaking URLs | Session / Validated |
| `POST /api/1.3/log` | Record custom client telemetry events into `AppAuditLog` | Session ID |
| `POST /api/1.3/flags` | Fetch live feature flags and kill-switch states | Session ID |
| `POST /api/1.3/offline-license` | Issue Ed25519-signed `keystack-lic-v1` offline license artifact | Validated Session |
| `POST /api/1.3/logout` | Invalidate active client session token immediately | Session ID |

Starter integration snippets are included in-app for **C++, C# (.NET), Rust, Go, Java / Kotlin, Python, TypeScript / JavaScript, PHP, and Lua**.

---

## Quick Start (Self-Hosting)

### Prerequisites

- **Node.js `>= 24`** (or latest **Bun**) and **PostgreSQL 16+** (Neon Free Tier supported out of the box)
- **Backblaze B2** private bucket (or any S3-compatible provider such as Cloudflare R2 or AWS S3) for avatars and protected binaries

### Local Installation

1. **Clone the repository and install dependencies**:
   ```bash
   git clone https://github.com/jahid-ekbal/keystack.git
   cd keystack
   bun install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Fill in required secrets inside `.env` (generate random keys with `openssl rand -base64 32` and `openssl rand -hex 32`).

3. **Generate Prisma client, push migrations, and seed starter accounts**:
   ```bash
   bunx prisma generate
   bunx prisma migrate dev
   bunx prisma db seed
   ```

4. **Start the development or production server**:
   ```bash
   bun run dev
   ```
   Open `http://localhost:3000` in your browser.

### Environment Variables Reference

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical public URL (for QR links, API docs, and client URLs) |
| `DATABASE_URL` | Yes | Pooled PostgreSQL connection string for runtime queries |
| `DIRECT_URL` | Yes | Direct unpooled PostgreSQL connection string for Prisma CLI migrations |
| `BETTER_AUTH_SECRET` | Yes | 32+ character secret used to sign Better Auth session cookies |
| `BETTER_AUTH_URL` | Yes | Base URL matched by Better Auth server verification |
| `BETTER_AUTH_ALLOWED_ORIGINS` | Yes | Comma-separated allowed browser origins |
| `KEYSTACK_ENCRYPTION_KEY` | Yes | 64 hex character (32-byte) AES-256-GCM master key for secrets at rest |
| `CRON_SECRET` | Yes | Bearer secret authenticating scheduled `POST /api/cron/cleanup` requests |
| `S3_ENDPOINT` / `S3_REGION` | Optional | Backblaze B2 S3 endpoint URL and bucket region |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` / `S3_BUCKET_NAME` | Optional | Backblaze B2 API key credentials and private bucket name |

### Backblaze B2 Bucket CORS (Direct Presigned Uploads)

Apply the following CORS rule on your private Backblaze B2 bucket so direct browser presigned uploads work cleanly:

```json
[
  {
    "corsRuleName": "keystack-direct-uploads",
    "allowedOrigins": ["http://localhost:3000"],
    "allowedOperations": ["s3_put", "s3_get", "s3_head"],
    "allowedHeaders": ["*"],
    "exposeHeaders": ["ETag"],
    "maxAgeSeconds": 3600
  }
]
```

### One-Command Docker Deployment

```bash
docker compose up -d --build
```

Includes a dedicated PostgreSQL 17 Alpine service with healthchecks and persistent volumes configured in `docker-compose.yml`.

---

## Project Architecture & Code Conventions

```text
keystack/
├── docs/
│   ├── diagrams/              # Dual Light + Dark sequential animated SVG workflows
│   └── screenshots/           # Production desktop & mobile UI showcase captures
├── prisma/
│   ├── schema.prisma          # PostgreSQL data model + indexes
│   └── seed.ts                # Starter admin & developer seed script
├── public/assets/             # Vector logos, sky/cosmos theme toggle SVGs, cursors, shaders
└── src/
    ├── app/
    │   ├── (public)/          # Landing hero, docs playground, auth pages, /u/[uid] profiles
    │   ├── (private)/         # Dashboard, apps workspace, /apps/[appId] tabs, /admin console
    │   └── api/1.3/           # 13 versioned KeyAuth-compatible licensing POST endpoints
    ├── components/
    │   ├── Layout/            # Route-aware PublicHeader, Footer, DashboardSidebar, MobileBottomNav
    │   ├── landing/           # ScrollWorldLanding (GSAP + Lenis + R3F choreography)
    │   ├── three/             # Theme-reactive SolarGlobeCanvas & AxonTopologyStage
    │   ├── shared/            # Reusable StatCard, Skeletons, VaultBackdrop, CopyButton, SecretField
    │   └── ui/                # CipherBootLoader, TacticalCursor, ScrollTelemetryHUD
    └── lib/                   # v13-pipeline, Ed25519/AES/HMAC crypto, SSRF guard, LRU cache, S3
```

---

## Contributing & Community

Contributions, bug reports, security disclosures, and new SDK snippets are warmly welcome.

1. Fork the repository at [`jahid-ekbal/keystack`](https://github.com/jahid-ekbal/keystack).
2. Create a short, clean feature branch (e.g., `feat-rust-sdk`).
3. Run verification checks before opening a pull request:
   ```bash
   bun run lint:check
   bun run build
   ```
4. Submit a clear pull request describing your changes and verified behavior.

### Contributors

<a href="https://github.com/jahid-ekbal/keystack/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=jahid-ekbal/keystack" alt="KeyStack Contributors" />
</a>

---

## Support & License

If KeyStack saves your team SaaS licensing fees or helps ship your next product, consider giving this repository a **Star** and sharing it with other developers.

<div align="center">

[![Star KeyStack on GitHub](https://img.shields.io/badge/★_Star_this_Repository-d4ef65?style=for-the-badge&logo=github&logoColor=070806)](https://github.com/jahid-ekbal/keystack)

Released under the [MIT License](LICENSE) · Crafted by **Jahid Ekbal Mallick**

</div>
