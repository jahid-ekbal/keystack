"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

type CursorMode = "default" | "pointer";

export const TacticalCursor = () => {
  const prefersReduced = useReducedMotion();
  const cursorWrapperRef = useRef<HTMLDivElement | null>(null);

  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<CursorMode>("default");

  const isHoverTarget = (el: HTMLElement | null): boolean => {
    if (!el) return false;
    return Boolean(
      el.closest(
        "a, button, [role='button'], summary, label[for], input, select, textarea, [data-cursor='lock']",
      ),
    );
  };

  useEffect(() => {
    if (prefersReduced) return;
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!mq.matches) return;

    const frame = requestAnimationFrame(() => {
      document.documentElement.classList.add("custom-cursor-active");
      setEnabled(true);
    });

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const wrapper = cursorWrapperRef.current;
      if (wrapper) {
        wrapper.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0px)`;
      }
      setVisible(true);
      const target = e.target as HTMLElement | null;
      setMode(isHoverTarget(target) ? "pointer" : "default");
    };

    const handleLeave = () => setVisible(false);

    window.addEventListener("pointermove", handleMove, { passive: true });
    document.addEventListener("mouseleave", handleLeave);

    return () => {
      cancelAnimationFrame(frame);
      document.documentElement.classList.remove("custom-cursor-active");
      window.removeEventListener("pointermove", handleMove);
      document.removeEventListener("mouseleave", handleLeave);
    };
  }, [prefersReduced]);

  if (!enabled) return null;

  return (
    <div
      ref={cursorWrapperRef}
      aria-hidden="true"
      style={{
        pointerEvents: "none",
        position: "fixed",
        top: 0,
        left: 0,
        transform: "translate3d(-100px, -100px, 0px)",
        opacity: visible ? 1 : 0,
        zIndex: 9999,
      }}
    >
      <div
        className="pointer-events-none text-[#29292E] dark:text-[#DDDDDF]"
        style={{ height: 0, position: "relative", width: 0 }}
      >
        {mode === "pointer" ? (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            fill="currentColor"
            strokeWidth="0.5"
            viewBox="0 0 16 16"
            className="stroke-white/80 stroke-1 dark:stroke-black/75"
            style={{
              left: 0,
              position: "absolute",
              top: 0,
              transform: "translate(-13px, -3px)",
            }}
          >
            <path d="M8.5 1.75v2.716l.047-.002c.312-.012.742-.016 1.051.046.28.056.543.18.738.288.273.152.456.385.56.642l.132-.012c.312-.024.794-.038 1.158.108.37.148.689.487.88.716q.113.137.195.248h.582a2 2 0 0 1 1.99 2.199l-.272 2.715a3.5 3.5 0 0 1-.444 1.389l-1.395 2.441A1.5 1.5 0 0 1 12.42 16H6.118a1.5 1.5 0 0 1-1.342-.83l-1.215-2.43L1.07 8.589a1.517 1.517 0 0 1 2.373-1.852L5 8.293V1.75a1.75 1.75 0 0 1 3.5 0" />
          </svg>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-white stroke-1 dark:stroke-black"
            style={{
              left: 0,
              position: "absolute",
              top: 0,
              transform: "translate(-5px, -5px)",
            }}
          >
            <path d="M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z" />
          </svg>
        )}
      </div>
    </div>
  );
};
