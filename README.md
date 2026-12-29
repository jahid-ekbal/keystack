<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/assets/brand/logo-mark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="public/assets/brand/logo-mark-light.svg" />
  <img alt="KeyStack Emblem" src="public/assets/brand/logo-mark.svg" width="64" height="64" />
</picture>

<h1>KeyStack</h1>

<p><strong>One stack to license, auth, and protect your software.</strong></p>

<p>Self-hosted software licensing &amp; auth &#183; Next.js 16 &#183; PostgreSQL &#183; Better Auth &#183; Ed25519 &#183; Backblaze B2 &#183; Three.js</p>

<p>
  <a href="https://github.com/jahid-ekbal/keystack/stargazers"><img src="https://img.shields.io/github/stars/jahid-ekbal/keystack?style=flat-square&color=F9E2AF&labelColor=1E1E2E" alt="GitHub Stars" /></a>
  <a href="https://github.com/jahid-ekbal/keystack/network/members"><img src="https://img.shields.io/github/forks/jahid-ekbal/keystack?style=flat-square&color=7AA2F7&labelColor=1E1E2E" alt="GitHub Forks" /></a>
  <a href="https://github.com/jahid-ekbal/keystack/issues"><img src="https://img.shields.io/github/issues/jahid-ekbal/keystack?style=flat-square&color=CBA6F7&labelColor=1E1E2E" alt="Open Issues" /></a>
  <a href="https://github.com/jahid-ekbal/keystack/graphs/contributors"><img src="https://img.shields.io/github/contributors/jahid-ekbal/keystack?style=flat-square&color=89B4FA&labelColor=1E1E2E" alt="Contributors" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/jahid-ekbal/keystack?style=flat-square&color=A6E3A1&labelColor=1E1E2E" alt="MIT License" /></a>
  <a href="https://github.com/jahid-ekbal/keystack"><img src="https://komarev.com/ghpvc/?username=jahid-ekbal-keystack&style=flat-square&color=94E2D5&labelColor=1E1E2E&label=views" alt="Repo Views" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/platform-Self--Hosted%20%7C%20Docker%20%7C%20Vercel-1E1E2E?style=flat-square" alt="Platform" />
  <img src="https://img.shields.io/badge/Next.js-16.5-89B4FA?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/PostgreSQL-Prisma%207-7AA2F7?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Auth-Argon2id%20%2B%20Passkeys-A6E3A1?style=flat-square" alt="Argon2id Auth" />
  <img src="https://img.shields.io/badge/Crypto-Ed25519%20%2B%20AES--256--GCM-F9E2AF?style=flat-square" alt="Cryptography" />
</p>

[System Flows](#system-flows) · [Interface Showcase](#interface-showcase) · [API v1.3 Reference](#versioned-client-api-api13) · [Self-Hosting](#quick-start) · [Contributing](#contributing)

</div>

---

KeyStack is a 100% free, open-source (MIT) software licensing, HWID enforcement, and authentication platform engineered to eliminate recurring SaaS licensing fees. Built for desktop, CLI, game, and SaaS teams, it ships with Better Auth, OWASP Argon2id hashing, Ed25519 signatures, offline `.lic` licensing, private Backblaze B2 object storage, SSRF-guarded webhook relays, and real-time Three.js telemetry.

---

## System Flows

Every workflow card below animates sequentially step-by-step and adapts automatically to your GitHub Dark or Light theme.

### Architecture Overview (`keystack/architecture`)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/system-overview-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/diagrams/system-overview-light.svg" />
  <img alt="KeyStack architecture: Client SDKs and Web UI route through Edge Gateway across /api/1.3 Auth, Vault &amp; B2, and Admin &amp; Logs to signed PostgreSQL replies." src="docs/diagrams/system-overview-dark.svg" width="860" />
</picture>

> `Client SDKs` across 9 runtimes connect through an in-memory **LRU Edge Gateway** without needing Redis, fanning out cleanly into `/api/1.3` authentication, **AES-256-GCM Vault &amp; Backblaze B2**, and **Admin Governance** before returning signed PostgreSQL responses.

### 1. API v1.3 Security &amp; Anti-Replay Handshake (`keystack/v13-pipeline.ts`)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/pipeline-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/diagrams/pipeline-light.svg" />
  <img alt="KeyStack v1.3 pipeline: Client POST checks LRU cache and 120/min IP rate limits, validates anti-replay Nonce, IP policy, and binary SHA-256 hashes, then signs responses with Ed25519." src="docs/diagrams/pipeline-dark.svg" width="860" />
</picture>

### 2. Dashboard Auth, TOTP 2FA &amp; Immutable UID (`keystack/auth.ts`)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/auth-identity-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/diagrams/auth-identity-light.svg" />
  <img alt="KeyStack Better Auth flow: Credentials and WebAuthn Passkeys pass Argon2id and TOTP lockout checks, enforcing role guards, 9-digit Owner UID QR profiles, and Sharp B2 avatars." src="docs/diagrams/auth-identity-dark.svg" width="860" />
</picture>

### 3. License Lifecycle, Floating Seats &amp; Offline `.lic` (`keystack/offline-lic.ts`)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/license-engine-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/diagrams/license-engine-light.svg" />
  <img alt="KeyStack licensing engine: Batch Minting and key redemption enforce single HWID locks, N-device floating seats, or offline Ed25519 .lic bundles with live /check kill-switches." src="docs/diagrams/license-engine-dark.svg" width="860" />
</picture>

### 4. Private Backblaze B2 Vault &amp; SSRF Webhook Relay (`keystack/b2-ssrf.ts`)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/storage-webhook-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/diagrams/storage-webhook-light.svg" />
  <img alt="KeyStack B2 and webhook relay: Decrypts AES-256-GCM credentials, issues 120s S3 presigned URLs, blocks private/loopback SSRF egress via DNS pinning, and signs webhooks with HMAC-SHA256." src="docs/diagrams/storage-webhook-dark.svg" width="860" />
</picture>

---

## Interface Showcase

Every screen switches seamlessly between Obsidian Dark Mode and Botanical Light Mode across desktop and mobile viewports.

### Adaptive Dark &amp; Light Theme Previews

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Hero Workspace (3D Particle Globe)</strong><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/hero-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/hero-light.png" />
        <img alt="KeyStack Hero Workspace" src="docs/screenshots/hero-dark.png" />
      </picture>
    </td>
    <td width="50%" align="center">
      <strong>Axon 3D Security Architecture Stage</strong><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/axon-3d-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/axon-3d-light.png" />
        <img alt="KeyStack Axon 3D Stage" src="docs/screenshots/axon-3d-dark.png" />
      </picture>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Admin Governance Console</strong><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/admin-overview-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/admin-overview-light.png" />
        <img alt="KeyStack Admin Console" src="docs/screenshots/admin-overview-dark.png" />
      </picture>
    </td>
    <td width="50%" align="center">
      <strong>Vault Login &amp; WebAuthn Passkeys</strong><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/auth-login-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/auth-login-light.png" />
        <img alt="KeyStack Vault Login" src="docs/screenshots/auth-login-dark.png" />
      </picture>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Modular Security Primitives Grid</strong><br /><br />
      <img alt="KeyStack Feature Modules" src="docs/screenshots/bento-features-dark.png" />
    </td>
    <td width="50%" align="center">
      <strong>Interactive OpenAPI 3.1 &amp; 9-Language SDKs</strong><br /><br />
      <img alt="KeyStack Interactive API Docs" src="docs/screenshots/api-docs-playground.png" />
    </td>
  </tr>
</table>

### Responsive Mobile Console &amp; Core Highlights

<table>
  <tr>
    <td width="28%" align="center" valign="middle">
      <img alt="KeyStack Mobile Floating Navigation" src="docs/screenshots/dashboard-mobile.png" width="210" />
    </td>
    <td width="72%" valign="top">
      <ul>
        <li><strong>Zero SaaS Fees &amp; Zero Redis Required</strong>: Engineered for Neon PostgreSQL Free Tier and private Backblaze B2 S3 storage using fast server-side <code>lru-cache</code> plus Zustand state.</li>
        <li><strong>Full KeyAuth v1.3 REST Parity</strong>: Versioned JSON endpoints covering <code>init</code>, <code>login</code>, <code>register</code>, <code>license</code>, <code>upgrade</code>, <code>check</code>, <code>var</code>, <code>file</code>, <code>webhook</code>, <code>log</code>, <code>logout</code>, <code>flags</code>, and <code>offline-license</code>.</li>
        <li><strong>Asymmetric &amp; Anti-Tamper Cryptography</strong>: Optional per-app Ed25519 signing, timestamp and DB-locked nonce replay protection, AES-256-GCM secrets at rest, and SHA-256 client binary allowlisting.</li>
        <li><strong>Desktop Sidebar + Mobile Action Dock</strong>: Collapsible full-height navigation on desktop paired with a 5-slot mobile quick-action dock featuring a raised primary creation trigger.</li>
        <li><strong>Instant Developer DX</strong>: Custom interactive Try-It API explorer at <code>/docs</code>, OpenAPI 3.1 spec at <code>/api/openapi.json</code>, and copy-paste client starter code for 9 languages.</li>
      </ul>
    </td>
  </tr>
</table>

<details>
  <summary>View explicit Light Mode comparison gallery</summary>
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

## Per-App Modular Toggles

Configure only what your product requires in the **Create Application Wizard** (`/apps/new`) or anytime under **App Settings**:

| Module | Default | Capability |
| --- | --- | --- |
| **Core `/api/1.3` Engine** | Always ON | End-users, licenses, subscriptions, variables, logs, IP/HWID/country blacklists |
| **Ed25519 + Anti-Replay** | Toggleable | Response signing + `X-Timestamp` &amp; DB-backed `X-Nonce` verification |
| **Offline `.lic` Licensing** | Toggleable | Ed25519 signed `keystack-lic-v1` envelopes with configurable offline grace hours |
| **Multi-Device Floating Seats** | Toggleable | Concurrent `N`-device seat limits per license with cooldown resets |
| **SHA-256 Binary Verification** | Toggleable | Reject logins and file downloads from modified executables |
| **Feature Flags &amp; Kill-Switch** | Toggleable | Dynamic feature toggles and global remote build kill-switches |
| **Outbound Event Webhooks** | Toggleable | HMAC-SHA256 signed event notifications (`license.activated`, `binary.hash_rejected`) |

---

## Versioned Client API (`/api/1.3`)

Every client endpoint accepts `POST` JSON payloads and provides interactive testing at `/docs`.

| Endpoint | Purpose | Auth Scope |
| --- | --- | --- |
| `POST /api/1.3/init` | Initialize client handshake and check app version or pause state | App Credentials |
| `POST /api/1.3/login` | Authenticate end-user with Argon2id and bind HWID or floating seat | Session ID |
| `POST /api/1.3/register` | Create end-user account using an unused license key | Session ID |
| `POST /api/1.3/license` | Single-step key redemption and hardware activation | Session ID |
| `POST /api/1.3/upgrade` | Redeem a license key to extend expiry or upgrade subscription level | Validated Session |
| `POST /api/1.3/check` | Live heartbeat verifying session validity, bans, pause, and expiry | Session ID |
| `POST /api/1.3/var` | Read global app variables or read/write per-user key-value entries | Session / Validated |
| `POST /api/1.3/file` | Mint 120s Backblaze B2 presigned download URL for entitled tiers | Validated Session |
| `POST /api/1.3/webhook` | Proxy hidden webhook endpoints through SSRF-pinned DNS egress | Session / Validated |
| `POST /api/1.3/log` | Record client telemetry events into `AppAuditLog` | Session ID |
| `POST /api/1.3/flags` | Retrieve active remote feature flags and kill-switch states | Session ID |
| `POST /api/1.3/offline-license` | Generate Ed25519-signed `keystack-lic-v1` offline license artifact | Validated Session |
| `POST /api/1.3/logout` | Terminate active client session token | Session ID |

Starter SDK templates ship built-in for **C++, C# (.NET), Rust, Go, Java / Kotlin, Python, TypeScript / JavaScript, PHP, and Lua**.

---

## Quick Start

### 1. Local &amp; Self-Hosted Setup

```bash
git clone https://github.com/jahid-ekbal/keystack.git
cd keystack
bun install
cp .env.example .env
```

Generate secrets (`openssl rand -base64 32` for auth/cron, `openssl rand -hex 32` for master AES key), populate `.env`, then initialize PostgreSQL:

```bash
bunx prisma generate
bunx prisma migrate dev
bunx prisma db seed
bun run dev
```

### 2. Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Yes | Public origin for QR profiles, API docs, and client URLs |
| `DATABASE_URL` | Yes | Pooled PostgreSQL URL for runtime queries |
| `DIRECT_URL` | Yes | Unpooled PostgreSQL URL for Prisma CLI migrations |
| `BETTER_AUTH_SECRET` | Yes | 32+ character cookie signing secret |
| `BETTER_AUTH_URL` | Yes | Canonical auth origin URL |
| `BETTER_AUTH_ALLOWED_ORIGINS` | Yes | Comma-separated allowed browser origins |
| `KEYSTACK_ENCRYPTION_KEY` | Yes | 64-hex-char AES-256-GCM master key for secrets at rest |
| `CRON_SECRET` | Yes | Bearer secret protecting `POST /api/cron/cleanup` |
| `S3_ENDPOINT` / `S3_REGION` | Optional | Backblaze B2 S3 endpoint URL and region |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` / `S3_BUCKET_NAME` | Optional | Private B2 credentials and bucket name |

### 3. Backblaze B2 Bucket CORS

Add a CORS policy on your private Backblaze B2 bucket to allow direct browser presigned uploads:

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

### 4. Docker Compose Deployment

```bash
docker compose up -d --build
```

Starts the Next.js server alongside a health-checked PostgreSQL 17 Alpine database configured in `docker-compose.yml`.

---

## Contributing

Contributions, SDK additions, bug reports, and security audits are always welcome:

1. Fork [`jahid-ekbal/keystack`](https://github.com/jahid-ekbal/keystack) and create a short feature branch (`feat-go-sdk`).
2. Keep functions as arrow functions and follow project rules in [AGENTS.md](AGENTS.md).
3. Run typecheck, lint, and production build verification before submitting your pull request:
   ```bash
   bun run lint:check
   bun run build
   ```

### Contributors

<a href="https://github.com/jahid-ekbal/keystack/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=jahid-ekbal/keystack" alt="KeyStack Contributors" />
</a>

### Star History

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=jahid-ekbal/keystack&type=Date&theme=dark" />
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=jahid-ekbal/keystack&type=Date" width="680" />
</picture>

---

## License

Released under the [MIT License](LICENSE) · Crafted by **Jahid Ekbal Mallick**

If KeyStack helps you ship or protect your software, give this repo a **Star** so other developers can find it.
