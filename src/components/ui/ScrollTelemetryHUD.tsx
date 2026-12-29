"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export const ScrollTelemetryHUD = () => {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);
  const [canScroll, setCanScroll] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const [navLoading, setNavLoading] = useState(false);
  const scrollTimerRef = useRef<number>(0);

  useEffect(() => {
    const startNavFrame = requestAnimationFrame(() => setNavLoading(true));
    const doneNavTimer = window.setTimeout(() => setNavLoading(false), 360);
    return () => {
      cancelAnimationFrame(startNavFrame);
      window.clearTimeout(doneNavTimer);
    };
  }, [pathname]);

  useEffect(() => {
    const computeScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      setCanScroll(maxScroll > 180);
      const pct = maxScroll > 0 ? Math.min(100, Math.round((window.scrollY / maxScroll) * 100)) : 0;
      setProgress(pct);
    };

    const handleScroll = () => {
      computeScroll();
      setScrolling(true);
      window.clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = window.setTimeout(() => setScrolling(false), 240);
    };

    const initFrame = requestAnimationFrame(computeScroll);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", computeScroll, { passive: true });

    return () => {
      cancelAnimationFrame(initFrame);
      window.clearTimeout(scrollTimerRef.current);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", computeScroll);
    };
  }, [pathname]);

  const handleScrollAction = () => {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (progress >= 30) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollTo({
        top: Math.min(maxScroll, window.scrollY + Math.round(window.innerHeight * 0.85)),
        behavior: "smooth",
      });
    }
  };

  return (
    <>
      {/* Continuous top scroll progress and route navigation bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 right-0 left-0 z-[80] h-[2.5px] bg-transparent"
      >
        <div
          className={`from-primary via-amber-400 to-primary h-full bg-gradient-to-r transition-all duration-150 ${
            navLoading ? "w-full animate-pulse opacity-90" : scrolling ? "opacity-100" : "opacity-80"
          }`}
          style={{
            width: navLoading ? "100%" : `${canScroll ? Math.max(4, progress) : 0}%`,
            opacity: navLoading || (canScroll && progress > 0) ? 1 : 0,
          }}
        />
      </div>

      {/* Compact scroll up and scroll down quick action pill */}
      {canScroll && (
        <button
          type="button"
          data-cursor="lock"
          aria-label={progress >= 30 ? "Scroll to top" : "Scroll down"}
          onClick={handleScrollAction}
          className={cn(
            "border-border bg-card/90 text-foreground hover:border-primary/50 fixed right-4 bottom-24 z-40 items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] font-medium shadow-lg backdrop-blur-md transition-all md:bottom-5",
            progress > 4 ? "inline-flex" : "hidden md:inline-flex",
          )}
        >
          {progress >= 30 ? (
            <ArrowUp className="text-primary size-3.5" />
          ) : (
            <ArrowDown className="text-primary size-3.5" />
          )}
          <span className="tabular-nums">{progress}%</span>
        </button>
      )}
    </>
  );
};
