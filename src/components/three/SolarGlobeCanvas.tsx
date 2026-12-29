"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { useHydrated } from "@/hooks/useHydrated";

const GLOBE_VERT = `
attribute float aSize;
attribute float aLayer;
attribute float aHemisphere;

uniform float uTime;
uniform float uPointSize;
uniform float uScroll;

varying float vLayer;
varying float vDepth;
varying float vFalloff;
varying float vHemisphere;

void main() {
  vec3 pos = position;
  float breathe = 1.0 + sin(uTime * 0.72 + aLayer * 4.5 + pos.y * 1.4) * 0.012;
  pos *= breathe;
  pos *= 1.0 + clamp(uScroll, 0.0, 1.0) * 0.08;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = uPointSize * aSize * (1.0 / max(0.32, -mvPosition.z));
  gl_Position = projectionMatrix * mvPosition;

  vLayer = aLayer;
  vDepth = smoothstep(-2.0, 2.0, pos.z);
  vFalloff = smoothstep(2.65, 0.25, length(pos));
  vHemisphere = aHemisphere;
}
`;

const GLOBE_FRAG = `
precision highp float;

uniform vec3 uCoreColor;
uniform vec3 uLimeGold;
uniform vec3 uAmberFlame;
uniform float uIsLight;

varying float vLayer;
varying float vDepth;
varying float vFalloff;
varying float vHemisphere;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float alpha = smoothstep(0.5, 0.0, d);
  alpha *= alpha;

  vec3 baseHue = mix(uLimeGold, uAmberFlame, clamp(vHemisphere, 0.0, 1.0));
  vec3 color = mix(uCoreColor, baseHue, smoothstep(0.14, 0.92, vLayer + vHemisphere * 0.45));

  if (uIsLight > 0.5) {
    color = mix(color, baseHue * 0.92, 0.42);
    alpha *= mix(0.28, 0.86, clamp(vDepth * 0.8 + vLayer * 0.2, 0.0, 1.0));
  } else {
    color += vec3(0.95, 0.98, 0.72) * vDepth * 0.09;
    color = mix(color * 0.32, color, clamp(vFalloff + vLayer * 0.3, 0.0, 1.0));
    alpha *= mix(0.40, 1.0, clamp(vDepth * 0.8 + vLayer * 0.25, 0.0, 1.0));
  }

  gl_FragColor = vec4(color, alpha);
}
`;

const CORE_SPHERE_VERT = `
varying vec3 vNormalDir;
varying vec3 vViewDir;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vNormalDir = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const CORE_SPHERE_FRAG = `
precision mediump float;

uniform vec3 uSphereColor;
uniform float uMaxOpacity;

varying vec3 vNormalDir;
varying vec3 vViewDir;

void main() {
  float ndotv = clamp(dot(normalize(vNormalDir), normalize(vViewDir)), 0.0, 1.0);
  float feather = smoothstep(0.05, 0.85, pow(ndotv, 1.35));
  gl_FragColor = vec4(uSphereColor, feather * uMaxOpacity);
}
`;

const buildGlobeGeometry = () => {
  const sphereCount = 3400;
  const ringCount = 1100;
  const total = sphereCount + ringCount;
  const positions = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const layers = new Float32Array(total);
  const hemispheres = new Float32Array(total);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  let idx = 0;
  for (let i = 0; i < sphereCount; i++) {
    const phi = Math.acos(1 - 2 * ((i + 0.5) / sphereCount));
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const nx = Math.sin(phi) * Math.cos(theta);
    const ny = Math.cos(phi);
    const nz = Math.sin(phi) * Math.sin(theta);

    const cluster =
      Math.sin(phi * 4.5 + 0.7) * Math.cos(theta * 3.0 - 0.5) +
      0.45 * Math.sin(phi * 8.0 + theta * 5.0);
    const radiusScale = cluster > -0.05 ? 1.56 : 1.52;
    const isSparseOcean = cluster <= -0.05 && rand() > 0.22;

    const r = isSparseOcean ? radiusScale * 0.96 : radiusScale;
    positions[idx * 3] = nx * r;
    positions[idx * 3 + 1] = ny * r;
    positions[idx * 3 + 2] = nz * r;

    sizes[idx] = isSparseOcean ? 0.52 : 0.85 + rand() * 0.65;
    layers[idx] = isSparseOcean ? 0.15 : 0.45 + rand() * 0.35;
    hemispheres[idx] = Math.max(0, Math.min(1, (ny + 0.8) * 0.58));
    idx++;
  }

  for (let i = 0; i < ringCount; i++) {
    const angle = (i / ringCount) * Math.PI * 2;
    const r = 2.15 + (rand() - 0.5) * 0.16;
    const y = (rand() - 0.5) * 0.09;
    positions[idx * 3] = Math.cos(angle) * r;
    positions[idx * 3 + 1] = y;
    positions[idx * 3 + 2] = Math.sin(angle) * r;
    sizes[idx] = 0.62 + rand() * 0.52;
    layers[idx] = 0.78 + rand() * 0.22;
    hemispheres[idx] = 0.32 + rand() * 0.35;
    idx++;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("aLayer", new THREE.BufferAttribute(layers, 1));
  geo.setAttribute("aHemisphere", new THREE.BufferAttribute(hemispheres, 1));
  return geo;
};

interface GlobeMeshProps {
  scrollProgressRef: React.RefObject<number>;
  pointerRef: React.RefObject<{ x: number; y: number }>;
  reduced: boolean;
  isDark: boolean;
}

const GlobeMesh = ({
  scrollProgressRef,
  pointerRef,
  reduced,
  isDark,
}: GlobeMeshProps) => {
  const pointsRef = useRef<THREE.Points | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const coreMatRef = useRef<THREE.ShaderMaterial | null>(null);

  const geometry = useMemo(() => buildGlobeGeometry(), []);

  const initialUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPointSize: { value: 20.0 },
      uScroll: { value: 0 },
      uCoreColor: { value: new THREE.Color("#F4F8DF") },
      uLimeGold: { value: new THREE.Color("#D4EF65") },
      uAmberFlame: { value: new THREE.Color("#FF7A2F") },
      uIsLight: { value: 0 },
    }),
    [],
  );

  const coreUniforms = useMemo(
    () => ({
      uSphereColor: { value: new THREE.Color("#060705") },
      uMaxOpacity: { value: 0.9 },
    }),
    [],
  );

  useEffect(() => {
    const mat = materialRef.current;
    const core = coreMatRef.current;
    if (mat) {
      if (isDark) {
        mat.uniforms.uPointSize.value = 21.0;
        mat.uniforms.uCoreColor.value.set("#F4F8DF");
        mat.uniforms.uLimeGold.value.set("#D4EF65");
        mat.uniforms.uAmberFlame.value.set("#FF7A2F");
        mat.uniforms.uIsLight.value = 0;
      } else {
        mat.uniforms.uPointSize.value = 18.0;
        mat.uniforms.uCoreColor.value.set("#28350C");
        mat.uniforms.uLimeGold.value.set("#526B09");
        mat.uniforms.uAmberFlame.value.set("#C96512");
        mat.uniforms.uIsLight.value = 1;
      }
      mat.needsUpdate = true;
    }
    if (core) {
      core.uniforms.uSphereColor.value.set(isDark ? "#060705" : "#F7F8F3");
      core.uniforms.uMaxOpacity.value = isDark ? 0.9 : 0.78;
      core.needsUpdate = true;
    }
  }, [isDark]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const mat = materialRef.current;
    if (mat) {
      if (!reduced) {
        mat.uniforms.uTime.value += dt;
      }
      mat.uniforms.uScroll.value = scrollProgressRef.current ?? 0;
      mat.uniforms.uIsLight.value = isDark ? 0 : 1;
      if (isDark) {
        mat.uniforms.uPointSize.value = 21.0;
        mat.uniforms.uCoreColor.value.set("#F4F8DF");
        mat.uniforms.uLimeGold.value.set("#D4EF65");
        mat.uniforms.uAmberFlame.value.set("#FF7A2F");
      } else {
        mat.uniforms.uPointSize.value = 18.0;
        mat.uniforms.uCoreColor.value.set("#28350C");
        mat.uniforms.uLimeGold.value.set("#526B09");
        mat.uniforms.uAmberFlame.value.set("#C96512");
      }
    }

    const core = coreMatRef.current;
    if (core) {
      core.uniforms.uSphereColor.value.set(isDark ? "#060705" : "#F7F8F3");
      core.uniforms.uMaxOpacity.value = isDark ? 0.9 : 0.78;
    }

    if (pointsRef.current) {
      const targetRotY = reduced ? 0.35 : state.clock.elapsedTime * 0.11;
      const px = pointerRef.current?.x ?? 0;
      const py = pointerRef.current?.y ?? 0;
      pointsRef.current.rotation.y = targetRotY + px * 0.18;
      pointsRef.current.rotation.x = THREE.MathUtils.lerp(
        pointsRef.current.rotation.x,
        -0.28 + py * 0.12,
        dt * 4,
      );
      pointsRef.current.rotation.z = THREE.MathUtils.lerp(
        pointsRef.current.rotation.z,
        0.16 - px * 0.08,
        dt * 4,
      );
    }

    if (ringRef.current && !reduced) {
      ringRef.current.rotation.z += dt * 0.08;
    }
  });

  return (
    <group>
      <points ref={pointsRef} geometry={geometry}>
        <shaderMaterial
          key={isDark ? "globe-shader-dark" : "globe-shader-light"}
          ref={materialRef}
          vertexShader={GLOBE_VERT}
          fragmentShader={GLOBE_FRAG}
          uniforms={initialUniforms}
          transparent
          depthWrite={false}
          blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
        />
      </points>

      <mesh>
        <sphereGeometry args={[1.45, 32, 32]} />
        <shaderMaterial
          ref={coreMatRef}
          vertexShader={CORE_SPHERE_VERT}
          fragmentShader={CORE_SPHERE_FRAG}
          uniforms={coreUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>

      <mesh ref={ringRef} rotation={[1.25, 0.25, 0.15]}>
        <torusGeometry args={[2.16, 0.006, 8, 96]} />
        <meshBasicMaterial
          color={isDark ? "#F5B83D" : "#C47506"}
          transparent
          opacity={isDark ? 0.28 : 0.34}
        />
      </mesh>
    </group>
  );
};

interface SolarGlobeCanvasProps {
  scrollProgressRef: React.RefObject<number>;
}

export const SolarGlobeCanvas = ({ scrollProgressRef }: SolarGlobeCanvasProps) => {
  const prefersReduced = Boolean(useReducedMotion());
  const mounted = useHydrated();
  const { resolvedTheme } = useTheme();
  const isDark = !mounted || resolvedTheme !== "light";

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [inView, setInView] = useState(true);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointerRef.current.x = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerRef.current.y = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("pointermove", handleMove);
    };
  }, []);

  if (!webglReady || prefersReduced) {
    return (
      <div
        ref={containerRef}
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <Image
          src={
            isDark
              ? "/assets/images/hero-globe-poster-dark.svg"
              : "/assets/images/hero-globe-poster-light.svg"
          }
          alt=""
          aria-hidden="true"
          fill
          priority
          className="object-cover opacity-90"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-cursor="crosshair"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <Canvas
        dpr={[1, 1.6]}
        frameloop={inView ? "always" : "demand"}
        camera={{ position: [0, 0, 5.4], fov: 38 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            setWebglReady(false);
          });
        }}
      >
        <GlobeMesh
          scrollProgressRef={scrollProgressRef}
          pointerRef={pointerRef}
          reduced={prefersReduced}
          isDark={isDark}
        />
      </Canvas>
    </div>
  );
};
