"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { useHydrated } from "@/hooks/useHydrated";

export interface AxonNodeSpec {
  id: string;
  title: string;
  tag: string;
  accent: string;
  position: [number, number, number];
  height: number;
  metrics: Array<{ label: string; value: string }>;
  summary: string;
}

export const AXON_NODES: AxonNodeSpec[] = [
  {
    id: "auth-core",
    title: "Auth Core",
    tag: "CORE ENGINE",
    accent: "#D4EF65",
    position: [0, 0, 0],
    height: 1.05,
    metrics: [
      { label: "HASH", value: "Argon2id" },
      { label: "ENDPOINTS", value: "13 POST" },
      { label: "CACHE", value: "LRU 50ms" },
    ],
    summary: "Unified Better Auth + /api/1.3 session engine without Redis overhead.",
  },
  {
    id: "ed25519-vault",
    title: "Ed25519 Vault",
    tag: "CRYPTO SIGNER",
    accent: "#F5B83D",
    position: [-2.4, 0, -1.6],
    height: 0.78,
    metrics: [
      { label: "SIG ALG", value: "Ed25519" },
      { label: "NONCE", value: "DB-Locked" },
      { label: "OFFLINE", value: ".lic v1" },
    ],
    summary: "Asymmetric response signing, timestamp window, and offline .lic bundles.",
  },
  {
    id: "b2-storage",
    title: "Private B2 Vault",
    tag: "BINARY SHIELD",
    accent: "#3DDC84",
    position: [2.4, 0, -1.5],
    height: 0.86,
    metrics: [
      { label: "URL TTL", value: "120 sec" },
      { label: "HASH", value: "SHA-256" },
      { label: "SEATS", value: "N-Float" },
    ],
    summary: "Short-lived presigned Backblaze B2 downloads gated by binary digest.",
  },
  {
    id: "edge-flags",
    title: "Edge Kill-Switch",
    tag: "REMOTE FLAGS",
    accent: "#D4EF65",
    position: [-2.1, 0, 1.9],
    height: 0.65,
    metrics: [
      { label: "SYNC", value: "<100 ms" },
      { label: "MIN VER", value: "Enforced" },
      { label: "HWID", value: "Bound" },
    ],
    summary: "Instant global feature gates, version rollbacks, and HWID seat locks.",
  },
  {
    id: "webhook-relay",
    title: "Webhook Relay",
    tag: "SSRF GUARD",
    accent: "#F5B83D",
    position: [2.1, 0, 1.85],
    height: 0.72,
    metrics: [
      { label: "SIGN", value: "HMAC-256" },
      { label: "EGRESS", value: "Pinned IP" },
      { label: "RETRIES", value: "Auto 3x" },
    ],
    summary: "Server-side proxy and signed event hooks protected against SSRF.",
  },
];

interface IsoAssemblyProps {
  activeId: string;
  onSelect: (id: string) => void;
  scrollProgressRef: React.RefObject<number>;
  reduced: boolean;
  isDark: boolean;
}

const IsoAssembly = ({
  activeId,
  onSelect,
  scrollProgressRef,
  reduced,
  isDark,
}: IsoAssemblyProps) => {
  const groupRef = useRef<THREE.Group | null>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const routes = useMemo(() => {
    const center = new THREE.Vector3(0, 0.14, 0);
    return AXON_NODES.slice(1).map((node) => {
      const target = new THREE.Vector3(node.position[0], 0.14, node.position[2]);
      const mid = new THREE.Vector3(target.x * 0.5, 0.14, 0);
      return new THREE.CatmullRomCurve3([center, mid, target]);
    });
  }, []);

  const tubeGeometries = useMemo(
    () => routes.map((curve) => new THREE.TubeGeometry(curve, 24, 0.03, 8, false)),
    [routes],
  );

  useEffect(() => {
    return () => {
      tubeGeometries.forEach((g) => g.dispose());
    };
  }, [tubeGeometries]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const scroll = scrollProgressRef.current ?? 0;

    if (groupRef.current) {
      const targetYaw = -0.68 + (scroll - 0.5) * 0.35 + (reduced ? 0 : Math.sin(t * 0.35) * 0.05);
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetYaw,
        dt * 4,
      );
    }

    if (!reduced) {
      routes.forEach((curve, idx) => {
        const mesh = pulseRefs.current[idx];
        if (!mesh) return;
        const progress = (t * 0.42 + idx * 0.23) % 1;
        const pt = curve.getPointAt(progress);
        mesh.position.copy(pt);
      });
    }
  });

  return (
    <group ref={groupRef} rotation={[0.14, -0.68, 0]}>
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <boxGeometry args={[7.4, 0.12, 6.2]} />
        <meshStandardMaterial
          color={isDark ? "#0D100B" : "#E6ECD7"}
          roughness={isDark ? 0.75 : 0.65}
          metalness={isDark ? 0.35 : 0.12}
        />
      </mesh>
      <gridHelper
        key={isDark ? "grid-dark" : "grid-light"}
        args={[
          7.2,
          16,
          isDark ? "#2C351E" : "#9EAF7D",
          isDark ? "#192011" : "#CED9B6",
        ]}
        position={[0, -0.015, 0]}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.85, 1.02, 32]} />
        <meshBasicMaterial
          color={isDark ? "#D4EF65" : "#586F0A"}
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
        />
      </mesh>

      {tubeGeometries.map((geo, idx) => {
        const node = AXON_NODES[idx + 1];
        const isSelected = activeId === node.id || activeId === "auth-core";
        const conduitColor = isDark
          ? node.accent
          : node.accent === "#D4EF65"
            ? "#586F0A"
            : node.accent === "#F5B83D"
              ? "#C47506"
              : "#15803D";
        return (
          <group key={node.id}>
            <mesh geometry={geo}>
              <meshBasicMaterial
                color={conduitColor}
                transparent
                opacity={isSelected ? 0.78 : 0.28}
              />
            </mesh>
            <mesh
              ref={(el) => {
                pulseRefs.current[idx] = el;
              }}
            >
              <sphereGeometry args={[0.085, 12, 12]} />
              <meshBasicMaterial color={conduitColor} />
            </mesh>
          </group>
        );
      })}

      {AXON_NODES.map((node) => {
        const selected = activeId === node.id;
        const capColor = isDark
          ? node.accent
          : node.accent === "#D4EF65"
            ? "#586F0A"
            : node.accent === "#F5B83D"
              ? "#C47506"
              : "#15803D";
        return (
          <group
            key={node.id}
            position={node.position}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(node.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onSelect(node.id);
            }}
          >
            <mesh position={[0, 0.04, 0]}>
              <boxGeometry args={[1.25, 0.08, 1.25]} />
              <meshStandardMaterial
                color={
                  isDark
                    ? selected
                      ? "#202716"
                      : "#151911"
                    : selected
                      ? "#C5D4A5"
                      : "#DCE4C9"
                }
                roughness={0.5}
                metalness={isDark ? 0.5 : 0.18}
              />
            </mesh>

            <mesh position={[0, node.height * 0.5 + 0.08, 0]}>
              <boxGeometry args={[0.84, node.height, 0.84]} />
              <meshStandardMaterial
                color={
                  isDark
                    ? selected
                      ? "#323D24"
                      : "#22291C"
                    : selected
                      ? "#667F1A"
                      : "#96A873"
                }
                roughness={0.35}
                metalness={isDark ? 0.65 : 0.22}
              />
            </mesh>

            <mesh position={[0, node.height + 0.1, 0]}>
              <boxGeometry args={[0.74, 0.05, 0.74]} />
              <meshBasicMaterial
                color={capColor}
                transparent
                opacity={selected ? 0.95 : 0.52}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

interface AxonTopologyStageProps {
  scrollProgressRef: React.RefObject<number>;
}

export const AxonTopologyStage = ({ scrollProgressRef }: AxonTopologyStageProps) => {
  const prefersReduced = Boolean(useReducedMotion());
  const mounted = useHydrated();
  const { resolvedTheme } = useTheme();
  const isDark = !mounted || resolvedTheme !== "light";
  const [activeId, setActiveId] = useState<string>("auth-core");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? true),
      { threshold: 0.08 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const activeNode =
    AXON_NODES.find((n) => n.id === activeId) ?? AXON_NODES[0];

  const kpiRings = [
    { label: "ENDPOINTS", value: "13", pct: 92, color: isDark ? "#D4EF65" : "#586F0A" },
    { label: "SDKS", value: "9", pct: 86, color: isDark ? "#F5B83D" : "#C47506" },
    { label: "MODULES", value: "6", pct: 78, color: isDark ? "#3DDC84" : "#15803D" },
    { label: "SAAS FEE", value: "$0", pct: 100, color: isDark ? "#D4EF65" : "#586F0A" },
  ];

  return (
    <div
      ref={containerRef}
      className="border-border bg-card/95 relative overflow-hidden rounded-3xl border shadow-2xl"
    >
      {/* Axon Top Header Bar */}
      <div className="border-border flex flex-col gap-4 border-b px-5 py-4 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="bg-primary size-2.5 rounded-full shadow-[0_0_10px_var(--vireo-lime)]" />
            <h3 className="font-heading text-lg font-bold tracking-tight sm:text-xl">
              Licensing & Security Topology
            </h3>
          </div>
          <p className="text-muted-foreground font-mono text-[11px] tracking-[0.18em] uppercase">
            INIT / ED25519 / HWID LOCK / B2 VAULT / WEBHOOKS
          </p>
        </div>

        {/* 4 Circular KPI Progress Rings (Axon Style) */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
          {kpiRings.map((ring) => (
            <div key={ring.label} className="flex items-center gap-2.5">
              <svg viewBox="0 0 36 36" className="size-9 shrink-0 -rotate-90">
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="currentColor"
                  className="text-muted"
                  strokeWidth="3"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke={ring.color}
                  strokeWidth="3"
                  strokeDasharray={`${(ring.pct / 100) * 88} 88`}
                  strokeLinecap="round"
                />
              </svg>
              <div>
                <div className="text-muted-foreground font-mono text-[9px] tracking-wider uppercase">
                  {ring.label}
                </div>
                <div className="font-heading text-sm font-bold tabular-nums">
                  {ring.value}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Center 3D Isometric Stage + Interactive Node Inspector */}
      <div className="axon-iso-grid relative grid min-h-[400px] grid-cols-1 lg:grid-cols-[1fr_320px]">
        <div data-cursor="crosshair" className="relative h-[320px] sm:h-[420px]">
          <Canvas
            dpr={[1, 1.5]}
            frameloop={inView ? "always" : "demand"}
            camera={{ position: [5.6, 4.9, 5.8], fov: 36 }}
            gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          >
            <ambientLight intensity={isDark ? 0.75 : 1.05} />
            <directionalLight
              position={[4, 8, 3]}
              intensity={isDark ? 1.8 : 1.45}
              color={isDark ? "#F7FFE0" : "#FFFFFF"}
            />
            <directionalLight
              position={[-5, 3, -4]}
              intensity={isDark ? 0.8 : 0.65}
              color={isDark ? "#F5B83D" : "#E6AD4D"}
            />
            <IsoAssembly
              activeId={activeId}
              onSelect={setActiveId}
              scrollProgressRef={scrollProgressRef}
              reduced={prefersReduced}
              isDark={isDark}
            />
          </Canvas>

          <div className="pointer-events-none absolute bottom-3 left-4 flex flex-wrap items-center gap-2">
            {AXON_NODES.map((n) => (
              <button
                key={n.id}
                type="button"
                data-cursor="lock"
                onClick={() => setActiveId(n.id)}
                className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-wider uppercase transition-all ${
                  activeId === n.id
                    ? "border-primary bg-primary text-primary-foreground font-semibold"
                    : "border-border bg-card/85 text-muted-foreground hover:border-primary/45 hover:text-foreground backdrop-blur-sm"
                }`}
              >
                <span
                  className="size-1.5 rounded-full"
                  style={{
                    backgroundColor:
                      activeId === n.id
                        ? isDark
                          ? "#090C04"
                          : "#FAFCF2"
                        : n.accent,
                  }}
                />
                {n.title}
              </button>
            ))}
          </div>
        </div>

        {/* Axon Floating Node Metric Card */}
        <div className="border-border bg-background/80 flex flex-col justify-between gap-4 border-t p-5 backdrop-blur-md lg:border-t-0 lg:border-l">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span
                className="border-border bg-card inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] tracking-wider uppercase"
              >
                <span
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: activeNode.accent }}
                />
                {activeNode.tag}
              </span>
              <span className="text-primary font-mono text-[10px]">ACTIVE NODE</span>
            </div>

            <div>
              <h4 className="font-heading text-xl font-bold">{activeNode.title}</h4>
              <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                {activeNode.summary}
              </p>
            </div>

            <div className="border-border bg-card/90 space-y-2 rounded-xl border p-3.5">
              {activeNode.metrics.map((m) => (
                <div
                  key={m.label}
                  className="border-border/60 flex items-center justify-between border-b pb-1.5 font-mono text-xs last:border-0 last:pb-0"
                >
                  <span className="text-muted-foreground text-[11px]">{m.label}</span>
                  <span className="text-foreground font-semibold">{m.value}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-muted-foreground font-mono text-[10px] uppercase">
            Hover or click any 3D module to inspect pipeline state
          </p>
        </div>
      </div>

      {/* Axon Bottom 3 Live Telemetry Footer Cards */}
      <div className="border-border grid grid-cols-1 gap-4 border-t p-4 sm:p-5 md:grid-cols-3">
        {[
          {
            title: "SESSION PIPELINE",
            stat: "13 Endpoints",
            color: isDark ? "#D4EF65" : "#586F0A",
            bars: [42, 65, 58, 78, 86, 94, 88],
          },
          {
            title: "ED25519 VERIFICATION",
            stat: "Zero-Replay",
            color: isDark ? "#F5B83D" : "#C47506",
            bars: [55, 68, 72, 80, 91, 96, 100],
          },
          {
            title: "OFFLINE & FLOATING SEATS",
            stat: "N-Device Lock",
            color: isDark ? "#3DDC84" : "#15803D",
            bars: [38, 52, 64, 70, 76, 85, 92],
          },
        ].map((item) => (
          <div
            key={item.title}
            className="border-border bg-background/70 flex flex-col justify-between gap-3 rounded-xl border p-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-muted-foreground">{item.title}</span>
              </div>
              <span className="border-primary/30 bg-primary/10 text-primary rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold">
                LIVE
              </span>
            </div>
            <div className="flex items-end justify-between gap-4">
              <span className="font-heading text-lg font-bold">{item.stat}</span>
              <div className="flex h-8 items-end gap-1">
                {item.bars.map((h, i) => (
                  <span
                    key={i}
                    className="w-2 rounded-t-sm transition-all"
                    style={{
                      height: `${h}%`,
                      backgroundColor: item.color,
                      opacity: 0.35 + (i / item.bars.length) * 0.65,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
