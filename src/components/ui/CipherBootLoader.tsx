"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "motion/react";

const BOOT_KEY = "keystack:boot-sequence-v2";

const BOOT_STAGES = [
  "INITIALIZING KEYSTACK CORE",
  "VERIFYING ED25519 ROOT",
  "MOUNTING AXON 3D STAGE",
  "READY FOR TELEMETRY",
];

const VERT_SRC = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAG_SRC = `
precision mediump float;
uniform float uTime;
uniform float uProgress;
uniform vec2 uResolution;
uniform float uReducedMotion;
uniform vec3 uBgColor;
uniform vec3 uLimeGold;
uniform vec3 uAmberGold;
varying vec2 vUv;

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  vec2 p = (vUv - 0.5) * aspect;
  float r = length(p);
  float angle = atan(p.y, p.x);

  float normAngle = fract((1.5707963 - angle) / 6.2831853);
  float arcMask = step(normAngle, clamp(uProgress, 0.04, 1.0));

  float ringRadius = 0.23 + 0.015 * uProgress;
  float ringDist = abs(r - ringRadius);
  float coreBand = smoothstep(0.011, 0.001, ringDist) * arcMask;
  float haloBand = smoothstep(0.06, 0.002, ringDist) * arcMask;

  float motionPhase = uReducedMotion > 0.5 ? 0.0 : uTime * 3.1;
  float pulse = 0.65 + 0.35 * sin(angle * 6.0 - motionPhase);

  float segAngle = fract(normAngle * 24.0);
  float segDash = step(0.28, segAngle);
  float outerRing = smoothstep(0.005, 0.001, abs(r - (ringRadius + 0.055))) * segDash * 0.45;

  vec3 ringColor = mix(uAmberGold, uLimeGold, pulse);

  vec3 col = uBgColor;
  col = mix(col, ringColor, clamp(haloBand * 0.38, 0.0, 0.65));
  col = mix(col, ringColor, clamp(coreBand * 1.1, 0.0, 1.0));
  col = mix(col, uAmberGold, clamp(outerRing * 0.75, 0.0, 0.85));

  gl_FragColor = vec4(col, 1.0);
}`;

export const CipherBootLoader = () => {
  const prefersReduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [fading, setFading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(BOOT_KEY) === "1") return;
    } catch {
      return;
    }

    const darkActive = document.documentElement.classList.contains("dark");
    const mountFrame = requestAnimationFrame(() => {
      setIsDark(darkActive);
      setVisible(true);
    });

    let raf = 0;
    let fadeTimer = 0;
    let gl: WebGLRenderingContext | null = null;
    let prog: WebGLProgram | null = null;
    let buf: WebGLBuffer | null = null;

    const startTime = performance.now();
    const totalMs = prefersReduced ? 320 : 880;

    const initWebGL = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl = canvas.getContext("webgl", {
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
      });
      if (!gl) return;

      const compile = (type: number, src: string) => {
        if (!gl) return null;
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };

      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) return;
      prog = gl.createProgram();
      if (!prog) return;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.useProgram(prog);

      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW,
      );
      const loc = gl.getAttribLocation(prog, "aPosition");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const tick = (now: number) => {
      if (!gl && canvasRef.current) initWebGL();
      const elapsed = now - startTime;
      const raw = Math.min(1, elapsed / totalMs);
      const eased = 1 - Math.pow(1 - raw, 3);
      const pct = Math.round(eased * 100);
      setProgress(pct);

      if (gl && prog && canvasRef.current) {
        gl.uniform1f(gl.getUniformLocation(prog, "uTime"), elapsed * 0.001);
        gl.uniform1f(gl.getUniformLocation(prog, "uProgress"), eased);
        gl.uniform2f(
          gl.getUniformLocation(prog, "uResolution"),
          canvasRef.current.width,
          canvasRef.current.height,
        );
        gl.uniform1f(
          gl.getUniformLocation(prog, "uReducedMotion"),
          prefersReduced ? 1 : 0,
        );
        if (darkActive) {
          gl.uniform3f(gl.getUniformLocation(prog, "uBgColor"), 0.027, 0.031, 0.024);
          gl.uniform3f(gl.getUniformLocation(prog, "uLimeGold"), 0.831, 0.937, 0.396);
          gl.uniform3f(gl.getUniformLocation(prog, "uAmberGold"), 0.961, 0.722, 0.239);
        } else {
          gl.uniform3f(gl.getUniformLocation(prog, "uBgColor"), 0.969, 0.973, 0.953);
          gl.uniform3f(gl.getUniformLocation(prog, "uLimeGold"), 0.345, 0.435, 0.039);
          gl.uniform3f(gl.getUniformLocation(prog, "uAmberGold"), 0.769, 0.459, 0.024);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      if (raw < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        try {
          sessionStorage.setItem(BOOT_KEY, "1");
        } catch {
          // Ignore private storage errors
        }
        setFading(true);
        fadeTimer = window.setTimeout(() => setVisible(false), 320);
      }
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(mountFrame);
      cancelAnimationFrame(raf);
      window.clearTimeout(fadeTimer);
      if (gl && buf) gl.deleteBuffer(buf);
      if (gl && prog) gl.deleteProgram(prog);
    };
  }, [prefersReduced]);

  if (!visible) return null;

  const stageIdx = Math.min(
    BOOT_STAGES.length - 1,
    Math.floor((progress / 100) * BOOT_STAGES.length),
  );

  return (
    <div
      data-boot-loader="true"
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="KeyStack environment initialization"
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center transition-opacity duration-300 ${
        isDark ? "bg-[#070806]" : "bg-[#f7f8f3]"
      } ${fading ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <Image
        src={
          isDark
            ? "/assets/hud/loader-reticle-dark.svg"
            : "/assets/hud/loader-reticle-light.svg"
        }
        alt=""
        aria-hidden="true"
        width={176}
        height={176}
        priority
        className={`pointer-events-none relative size-44 opacity-85 ${
          prefersReduced ? "" : "animate-[spin_14s_linear_infinite]"
        }`}
      />
      <div className="pointer-events-none absolute flex flex-col items-center gap-1 text-center">
        <span className="font-heading text-primary text-3xl font-bold tabular-nums">
          {String(progress).padStart(2, "0")}%
        </span>
        <span className="text-muted-foreground font-mono text-[10px] tracking-[0.22em] uppercase">
          {BOOT_STAGES[stageIdx]}
        </span>
      </div>
    </div>
  );
};
