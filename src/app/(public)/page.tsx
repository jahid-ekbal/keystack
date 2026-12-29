import Link from "next/link";
import {
  ArrowRight,
  Binary,
  Flag,
  KeyRound,
  Lock,
  ShieldCheck,
  Terminal,
  Webhook,
  HardDrive,
} from "lucide-react";
import { BentoCard, BentoGrid } from "@/components/magicui/bento-grid";
import { BorderBeam } from "@/components/magicui/border-beam";
import { GridPattern } from "@/components/magicui/grid-pattern";
import { Marquee } from "@/components/magicui/marquee";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { buttonVariants } from "@/components/shadcnui/button";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "KeyStack | Open-Source Software Licensing & Auth",
  description:
    "Self-hosted, 100% free software licensing and authentication platform built with Next.js, Neon PostgreSQL, Better Auth, Argon2id, and Backblaze B2.",
};

const LANGUAGES = [
  "C++",
  "C# (.NET)",
  "Rust",
  "Go",
  "Java / Kotlin",
  "Python",
  "TypeScript",
  "Node.js",
  "Bun",
  "Electron",
  "React Native",
  "PHP",
  "Lua",
];

const BENTO_FEATURES = [
  {
    name: "KeyAuth-Compatible /api/1.3 REST Engine",
    description:
      "Versioned JSON endpoints for init, login, register, license, upgrade, check, var, file, webhook, log, logout, flags, and offline-license.",
    Icon: Terminal,
    className: "md:col-span-2",
    href: "/docs",
    cta: "Explore API Reference",
    background: (
      <div className="text-muted-foreground/25 pointer-events-none absolute top-4 right-6 font-mono text-xs leading-6">
        <div>POST /api/1.3/init</div>
        <div>POST /api/1.3/login</div>
        <div>POST /api/1.3/license</div>
        <div>POST /api/1.3/offline-license</div>
        <div>POST /api/1.3/flags</div>
      </div>
    ),
  },
  {
    name: "Ed25519 + Anti-Replay",
    description:
      "Per-app asymmetric signing with X-Signature, X-Timestamp, and database-backed X-Nonce protection.",
    Icon: ShieldCheck,
    className: "md:col-span-1",
    background: (
      <div className="from-primary/10 absolute inset-0 bg-gradient-to-br via-transparent to-transparent">
        <div className="text-muted-foreground/25 absolute top-4 right-5 text-right font-mono text-[11px] leading-5">
          <div>X-Signature-Alg: Ed25519</div>
          <div>X-Nonce: 8f9c2a...</div>
        </div>
      </div>
    ),
  },
  {
    name: "Offline .lic & Floating Seats",
    description:
      "Issue signed offline license files with configurable grace windows and N-device floating seats per license.",
    Icon: Lock,
    className: "md:col-span-1",
    background: (
      <div className="from-chart-3/10 absolute inset-0 bg-gradient-to-tr via-transparent to-transparent">
        <div className="text-muted-foreground/25 absolute top-4 right-5 text-right font-mono text-[11px] leading-5">
          <div>format: keystack-lic-v1</div>
          <div>grace: 48h · seats: N</div>
        </div>
      </div>
    ),
  },
  {
    name: "Protected Files & Binary Integrity",
    description:
      "Store client builds safely in private Backblaze B2 buckets with short-lived presigned URLs and SHA-256 hash verification.",
    Icon: HardDrive,
    className: "md:col-span-2",
    background: (
      <div className="from-primary/10 absolute inset-0 bg-gradient-to-tl via-transparent to-transparent">
        <div className="text-muted-foreground/25 absolute top-4 right-6 text-right font-mono text-[11px] leading-5">
          <div>bucket: private-b2 · ttl: 120s</div>
          <div>sha256: allowlisted-builds-only</div>
        </div>
      </div>
    ),
  },
  {
    name: "Remote Feature Flags & Kill-Switch",
    description:
      "Disable compromised features or outdated releases globally in milliseconds without pushing a new binary.",
    Icon: Flag,
    className: "md:col-span-1",
    background: (
      <div className="from-chart-2/10 absolute inset-0 bg-gradient-to-b via-transparent to-transparent">
        <div className="text-muted-foreground/25 absolute top-4 right-5 text-right font-mono text-[11px] leading-5">
          <div>killSwitch: false</div>
          <div>minVersion: 1.0.0</div>
        </div>
      </div>
    ),
  },
  {
    name: "Proxy & Outbound Event Webhooks",
    description:
      "Keep Discord and internal endpoints hidden server-side, plus HMAC-signed event webhooks with automatic retries.",
    Icon: Webhook,
    className: "md:col-span-1",
    background: (
      <div className="from-chart-4/10 absolute inset-0 bg-gradient-to-b via-transparent to-transparent">
        <div className="text-muted-foreground/25 absolute top-4 right-5 text-right font-mono text-[11px] leading-5">
          <div>license.activated</div>
          <div>X-KeyStack-Signature</div>
        </div>
      </div>
    ),
  },
  {
    name: "Argon2id & AES-256-GCM",
    description:
      "OWASP-tuned Argon2id password hashing for both dashboard accounts and end-users, with encrypted secrets at rest.",
    Icon: Binary,
    className: "md:col-span-1",
    background: (
      <div className="from-primary/10 absolute inset-0 bg-gradient-to-b via-transparent to-transparent">
        <div className="text-muted-foreground/25 absolute top-4 right-5 text-right font-mono text-[11px] leading-5">
          <div>argon2id · 19 MiB</div>
          <div>aes-256-gcm at rest</div>
        </div>
      </div>
    ),
  },
];

const LandingPage = () => {
  return (
    <div className="relative overflow-hidden">
      <section className="relative mx-auto flex max-w-7xl flex-col items-center px-6 pt-20 pb-20 text-center sm:pt-28 sm:pb-24">
        <GridPattern
          width={44}
          height={44}
          squares={[
            [4, 2],
            [9, 4],
            [14, 1],
            [7, 7],
            [18, 5],
          ]}
          className="[mask-image:radial-gradient(600px_circle_at_center,white,transparent)]"
        />

        <div className="border-primary/30 bg-primary/10 text-primary relative mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium">
          <KeyRound className="size-3.5" />
          <span>100% Free, Open Source (MIT), Zero Payment Gateways</span>
        </div>

        <h1 className="font-heading relative max-w-4xl text-4xl font-bold tracking-tight sm:text-6xl">
          One stack to license, auth, and protect your software.
        </h1>

        <p className="text-muted-foreground relative mt-6 max-w-2xl text-base leading-relaxed sm:text-lg">
          A modern, self-hosted alternative to KeyAuth built with Next.js, Neon
          PostgreSQL, Better Auth, Argon2id, and Backblaze B2. Deploy anywhere
          without Redis or recurring SaaS fees.
        </p>

        <div className="relative mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/register"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "relative overflow-hidden px-6",
            )}
          >
            <span>Start Self-Hosting</span>
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/docs"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            View /api/1.3 Docs
          </Link>
        </div>

        <div className="border-border bg-card/80 relative mt-14 w-full max-w-4xl overflow-hidden rounded-2xl border p-6 shadow-xl backdrop-blur-sm">
          <BorderBeam size={110} duration={8} />
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <div className="space-y-1">
              <div className="text-primary font-heading text-3xl font-bold">
                <NumberTicker value={13} />
              </div>
              <p className="text-muted-foreground text-xs uppercase tracking-wider">
                REST Endpoints
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-primary font-heading text-3xl font-bold">
                <NumberTicker value={9} />
              </div>
              <p className="text-muted-foreground text-xs uppercase tracking-wider">
                SDK Templates
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-primary font-heading text-3xl font-bold">
                <NumberTicker value={6} />
              </div>
              <p className="text-muted-foreground text-xs uppercase tracking-wider">
                Per-App Modules
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-primary font-heading text-3xl font-bold">
                $<NumberTicker value={0} />
              </div>
              <p className="text-muted-foreground text-xs uppercase tracking-wider">
                Monthly Cost
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-border bg-muted/20 border-y py-6">
        <p className="text-muted-foreground mb-3 text-center text-xs font-medium uppercase tracking-widest">
          Ready-to-copy SDK snippets for every runtime
        </p>
        <Marquee pauseOnHover className="[--duration:30s]">
          {LANGUAGES.map((lang) => (
            <div
              key={lang}
              className="border-border bg-card rounded-full border px-4 py-1.5 font-mono text-xs font-medium"
            >
              {lang}
            </div>
          ))}
        </Marquee>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-12 text-center">
          <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            Security-first licensing primitives
          </h2>
          <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-sm sm:text-base">
            Every application ships with core licensing, subscriptions, HWID
            locking, blacklists, variables, and audit logs. Enable advanced
            modules per app during creation.
          </p>
        </div>

        <BentoGrid>
          {BENTO_FEATURES.map((feature) => (
            <BentoCard key={feature.name} {...feature} />
          ))}
        </BentoGrid>
      </section>
    </div>
  );
};

export default LandingPage;
