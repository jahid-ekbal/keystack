# KeyStack

> One stack to license, auth, and protect.

KeyStack is a 100% free, open-source (MIT), self-hosted software licensing and authentication platform built with Next.js App Router, Neon PostgreSQL, Prisma 7, Better Auth with Argon2id, Backblaze B2, Zustand, Magic UI, shadcn/ui, `date-fns`, `react-hook-form` with Zod, and `use-file-picker`.

## Features

- **Core KeyAuth parity (`/api/1.3`)**: `init`, `login`, `register`, `license`, `upgrade`, `check`, `var`, `file`, `webhook`, `log`, `logout`, `flags`, and `offline-license`.
- **Optional per-app modules**: Ed25519 asymmetric signatures with anti-replay (`Timestamp + Nonce`), offline `.lic` envelopes & grace periods, multi-device floating seats, SHA-256 binary hash checks, remote feature flags & kill-switch, and HMAC-signed outbound event webhooks.
- **Dashboard & Auth**: Better Auth with Argon2id, `admin` & `user` roles, immutable 9-digit numeric `uid` with `/u/[uid]` public profile & QR code, username/email login, TOTP 2FA, WebAuthn Passkeys, and Backblaze B2 avatars/protected files.
- **Developer Experience**: OpenAPI 3.1 JSON (`/api/openapi.json`), custom interactive Try-It Playground (`/docs` and `/apps/[appId]/sdk`), and copy-paste starter snippets for C++, C#, Rust, Go, Java/Kotlin, Python, TS/JS, PHP, and Lua.
- **Zero Redis / Zero Payments**: Browser in-memory Zustand TTL cache plus server-side `lru-cache` with PostgreSQL fallback and configurable 7/14/30-day log retention cleanup (`POST /api/cron/cleanup`).

## Quick Start

1. Copy `.env.example` to `.env` and populate `DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, `KEYSTACK_ENCRYPTION_KEY`, `CRON_SECRET`, and Backblaze B2 `S3_*` credentials.
2. Install dependencies:
   ```bash
   bun install
   ```
3. Generate Prisma client, apply migrations, and seed accounts:
   ```bash
   bunx prisma generate
   bunx prisma migrate dev
   bunx prisma db seed
   ```
4. Start the development server:
   ```bash
   bun run dev
   ```

## Backblaze B2 Bucket CORS (Direct Presigned Uploads)

Add a CORS rule on your private Backblaze B2 bucket allowing `PUT` and `GET` from your KeyStack origin (e.g., `http://localhost:3000` in development and your production domain):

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

## Self-Hosting with Docker Compose

```bash
docker compose up -d --build
```
