"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  ArrowUpRight,
  Binary,
  Flag,
  HardDrive,
  Lock,
  ShieldCheck,
  Terminal,
  Webhook,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import { BentoCard, BentoGrid } from "@/components/magicui/bento-grid";
import { Marquee } from "@/components/magicui/marquee";
import { buttonVariants } from "@/components/shadcnui/button";
import { AxonTopologyStage } from "@/components/three/AxonTopologyStage";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const SolarGlobeCanvas = dynamic(
  () =>
    import("@/components/three/SolarGlobeCanvas").then(
      (mod) => mod.SolarGlobeCanvas,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <Image
          src="/assets/images/hero-globe-poster-light.svg"
          alt=""
          aria-hidden="true"
          fill
          priority
          className="object-cover opacity-90 dark:hidden"
        />
        <Image
          src="/assets/images/hero-globe-poster-dark.svg"
          alt=""
          aria-hidden="true"
          fill
          priority
          className="hidden object-cover opacity-90 dark:block"
        />
      </div>
    ),
  },
);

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

const HERO_STEPS = [
  {
    num: "1",
    title: "Create Your App",
    detail: "Generate Owner UID, encrypted secret, and Ed25519 keys in one wizard.",
  },
  {
    num: "2",
    title: "Bind /api/1.3 SDK",
    detail: "Drop starter snippets for C++, Rust, C#, Python, or TypeScript in minutes.",
  },
  {
    num: "3",
    title: "Lock & Monitor Live",
    detail: "Enforce HWID seats, offline .lic files, feature kill-switches, and logs.",
  },
];

const TELEMETRY_LEFT = ["332.313", "72.113", "143.680", "22.473", "1.271.866"];
const TELEMETRY_RIGHT = ["019.402", "88.014", "409.120", "14.900", "2.048.512"];

const BENTO_FEATURES = [
  {
    name: "KeyAuth-Compatible /api/1.3 REST Engine",
    description:
      "Versioned JSON endpoints for init, login, register, license, upgrade, check, var, file, webhook, log, logout, flags, and offline-license.",
    Icon: Terminal,
    className: "md:col-span-2",
    href: "/docs",
    cta: "Explore API Reference",
    tone: "lime" as const,
    background: (
      <div className="text-primary/25 pointer-events-none absolute top-4 right-6 font-mono text-xs leading-6">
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
    tone: "amber" as const,
    background: (
      <div className="text-primary/25 absolute top-4 right-5 text-right font-mono text-[11px] leading-5">
        <div>X-Signature-Alg: Ed25519</div>
        <div>X-Nonce: 8f9c2a...</div>
      </div>
    ),
  },
  {
    name: "Offline .lic & Floating Seats",
    description:
      "Issue signed offline license files with configurable grace windows and N-device floating seats per license.",
    Icon: Lock,
    className: "md:col-span-1",
    tone: "lime" as const,
    background: (
      <div className="text-primary/25 absolute top-4 right-5 text-right font-mono text-[11px] leading-5">
        <div>format: keystack-lic-v1</div>
        <div>grace: 48h · seats: N</div>
      </div>
    ),
  },
  {
    name: "Protected Files & Binary Integrity",
    description:
      "Store client builds safely in private Backblaze B2 buckets with short-lived presigned URLs and SHA-256 hash verification.",
    Icon: HardDrive,
    className: "md:col-span-2",
    tone: "amber" as const,
    background: (
      <div className="text-primary/25 absolute top-4 right-6 text-right font-mono text-[11px] leading-5">
        <div>bucket: private-b2 · ttl: 120s</div>
        <div>sha256: allowlisted-builds-only</div>
      </div>
    ),
  },
  {
    name: "Remote Feature Flags & Kill-Switch",
    description:
      "Disable compromised features or outdated releases globally in milliseconds without pushing a new binary.",
    Icon: Flag,
    className: "md:col-span-1",
    tone: "lime" as const,
    background: (
      <div className="text-primary/25 absolute top-4 right-5 text-right font-mono text-[11px] leading-5">
        <div>killSwitch: false</div>
        <div>minVersion: 1.0.0</div>
      </div>
    ),
  },
  {
    name: "Proxy & Outbound Event Webhooks",
    description:
      "Keep Discord and internal endpoints hidden server-side, plus HMAC-signed event webhooks with automatic retries.",
    Icon: Webhook,
    className: "md:col-span-1",
    tone: "amber" as const,
    background: (
      <div className="text-primary/25 absolute top-4 right-5 text-right font-mono text-[11px] leading-5">
        <div>license.activated</div>
        <div>X-KeyStack-Signature</div>
      </div>
    ),
  },
  {
    name: "Argon2id & AES-256-GCM",
    description:
      "OWASP-tuned Argon2id password hashing for both dashboard accounts and end-users, with encrypted secrets at rest.",
    Icon: Binary,
    className: "md:col-span-1",
    tone: "lime" as const,
    background: (
      <div className="text-primary/25 absolute top-4 right-5 text-right font-mono text-[11px] leading-5">
        <div>argon2id · 19 MiB</div>
        <div>aes-256-gcm at rest</div>
      </div>
    ),
  },
];

export const ScrollWorldLanding = () => {
  const prefersReduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);

  useEffect(() => {
    if (prefersReduced) return;
    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [prefersReduced]);

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: rootRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });

      if (prefersReduced) return;

      gsap.from(".hero-reveal", {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
      });

      gsap.fromTo(
        ".bento-reveal",
        { y: 18, scale: 0.985 },
        {
          y: 0,
          scale: 1,
          duration: 0.5,
          stagger: 0.05,
          ease: "power3.out",
          immediateRender: false,
          scrollTrigger: {
            trigger: ".bento-grid-wrap",
            start: "top 92%",
            once: true,
          },
        },
      );
    },
    { scope: rootRef, dependencies: [prefersReduced] },
  );

  return (
    <div ref={rootRef} className="relative overflow-x-clip">
      {/* Chapter 1: Figma #5 Solar Particle Globe Hero + Vireo Lime-Gold Accents */}
      <section className="relative flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-between px-4 pt-12 pb-12 sm:px-6 sm:pt-16">
        <SolarGlobeCanvas scrollProgressRef={scrollProgressRef} />

        {/* Flanking soft telemetry numerals inspired by Figma #5 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-6 hidden -translate-y-1/2 flex-col gap-2 font-mono font-semibold text-amber-700/25 select-none dark:text-amber-400/20 xl:flex"
        >
          {TELEMETRY_LEFT.map((num, idx) => (
            <span
              key={num}
              style={{
                fontSize: `${15 + idx * 5}px`,
                opacity: 0.16 + idx * 0.14,
              }}
            >
              {num}
            </span>
          ))}
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-6 hidden -translate-y-1/2 flex-col items-end gap-2 font-mono font-semibold text-primary/20 select-none xl:flex"
        >
          {TELEMETRY_RIGHT.map((num, idx) => (
            <span
              key={num}
              style={{
                fontSize: `${15 + idx * 5}px`,
                opacity: 0.16 + idx * 0.14,
              }}
            >
              {num}
            </span>
          ))}
        </div>

        <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
          <div className="hero-reveal border-primary/35 bg-card/75 text-primary mb-5 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-xs font-medium backdrop-blur-md">
            <Image
              src="/assets/brand/badge-shield-3d-light.svg"
              alt=""
              aria-hidden="true"
              width={16}
              height={16}
              className="size-4 dark:hidden"
            />
            <Image
              src="/assets/brand/badge-shield-3d-dark.svg"
              alt=""
              aria-hidden="true"
              width={16}
              height={16}
              className="hidden size-4 dark:block"
            />
            <span>100% Free, Open Source (MIT), Zero SaaS Fees</span>
          </div>

          <h1 className="hero-reveal font-heading max-w-4xl text-4xl font-bold tracking-tight sm:text-6xl lg:text-[4.25rem] lg:leading-[1.05]">
            One stack to license, auth, and protect your software.
          </h1>

          <p className="hero-reveal text-muted-foreground mt-5 max-w-2xl text-sm leading-relaxed sm:text-lg">
            Self-hosted licensing and authentication engineered with Next.js,
            PostgreSQL, Better Auth, Argon2id, Ed25519 signing, and Backblaze B2.
          </p>

          {/* Figma #5 centered translucent gold-rimmed CTA + Docs link */}
          <div className="hero-reveal mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              data-cursor="lock"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "px-7 font-semibold",
              )}
            >
              <span>Start Self-Hosting</span>
              <ArrowUpRight className="size-4" />
            </Link>
            <Link
              href="/docs"
              data-cursor="lock"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "border-amber-600/35 bg-card/80 px-6 backdrop-blur-md hover:border-primary dark:border-amber-400/45 dark:bg-card/70",
              )}
            >
              <span>Explore /api/1.3 Docs</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>

        {/* Figma #5 anchored 3-step timeline dock in Vireo Lime-Gold */}
        <div className="hero-reveal border-border bg-card/85 relative z-10 mt-12 w-full max-w-4xl rounded-2xl border p-5 shadow-2xl backdrop-blur-md sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="text-muted-foreground font-mono text-[11px] tracking-[0.18em] uppercase">
              How KeyStack Operates
            </span>
            <span className="border-primary/30 bg-primary/10 text-primary rounded-full border px-2.5 py-0.5 font-mono text-[10px]">
              v2.0 // READY
            </span>
          </div>

          <div className="relative grid grid-cols-1 gap-6 md:grid-cols-3">
            <div
              aria-hidden="true"
              className="from-amber-600/40 via-primary/60 to-amber-600/40 dark:from-amber-400/50 dark:via-primary/60 dark:to-amber-400/50 absolute top-2.5 right-8 left-8 hidden h-px bg-gradient-to-r md:block"
            />
            {HERO_STEPS.map((step) => (
              <div key={step.num} className="relative space-y-2">
                <div className="bg-primary mx-auto hidden size-5 items-center justify-center rounded-full shadow-[0_0_16px_var(--vireo-glow)] md:flex">
                  <span className="bg-primary-foreground size-2 rounded-full" />
                </div>
                <div className="flex items-baseline gap-2 md:justify-center">
                  <span className="font-heading text-primary text-lg font-bold">
                    {step.num}
                  </span>
                  <h2 className="font-heading text-sm font-semibold">
                    {step.title}
                  </h2>
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed md:text-center">
                  {step.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Chapter 2: SDK Matrix Marquee */}
      <section className="border-border bg-card/40 border-y py-6">
        <p className="text-muted-foreground mb-3 text-center font-mono text-xs font-medium tracking-[0.2em] uppercase">
          Ready-to-copy SDK snippets for every runtime
        </p>
        <Marquee pauseOnHover className="[--duration:30s]">
          {LANGUAGES.map((lang) => (
            <div
              key={lang}
              className="border-border bg-card hover:border-primary/40 rounded-full border px-4 py-1.5 font-mono text-xs font-medium transition-colors"
            >
              {lang}
            </div>
          ))}
        </Marquee>
      </section>

      {/* Chapter 3: Figma #1 Axon 3D Isometric Interactive Architecture Stage */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mb-10 flex flex-col gap-3 text-center">
          <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            Live 3D Security Architecture
          </h2>
          <p className="text-muted-foreground mx-auto max-w-2xl text-sm sm:text-base">
            Every application routes client telemetry through hardware-bound
            sessions, asymmetric Ed25519 verification, and encrypted B2 storage.
          </p>
        </div>

        <AxonTopologyStage scrollProgressRef={scrollProgressRef} />
      </section>

      {/* Chapter 4: Vireo-Styled Bento Asset Cards */}
      <section className="bento-grid-wrap mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            Security-first licensing primitives
          </h2>
          <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-sm sm:text-base">
            Core licensing, subscriptions, HWID locking, blacklists, variables,
            and audit logs ship out of the box with per-app module controls.
          </p>
        </div>

        <BentoGrid>
          {BENTO_FEATURES.map((feature) => (
            <BentoCard
              key={feature.name}
              {...feature}
              className={cn("bento-reveal", feature.className)}
            />
          ))}
        </BentoGrid>
      </section>
    </div>
  );
};
