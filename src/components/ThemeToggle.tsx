"use client";

import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
}

export const ThemeToggle = ({ className }: ThemeToggleProps) => {
  const { resolvedTheme, setTheme } = useTheme();

  const handleToggle = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <button
      type="button"
      data-cursor="lock"
      aria-label="Toggle theme"
      onClick={handleToggle}
      className={cn(
        "border-border/80 dark:border-foreground/30 group relative flex h-7 w-14 shrink-0 cursor-pointer items-center overflow-hidden rounded-full border bg-[url('/assets/theme/toggle-bg-light.svg')] bg-cover bg-center bg-no-repeat px-1 shadow-xs transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:brightness-105 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none dark:bg-[url('/assets/theme/toggle-bg-dark.svg')]",
        className,
      )}
    >
      <span className="relative flex h-full w-full items-center" aria-hidden="true">
        <span className="absolute left-0 flex size-5 items-center justify-center rounded-full bg-white/25 shadow-[0_0_12px_rgba(255,248,200,0.85)] backdrop-blur-[1px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:translate-x-7 dark:scale-0 dark:opacity-0">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-white transition-transform duration-500 group-hover:rotate-45"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
          </svg>
        </span>

        <span className="absolute left-0 flex size-5 translate-x-0 scale-0 rotate-[270deg] items-center justify-center rounded-full bg-white/10 opacity-0 shadow-[0_0_12px_rgba(212,239,101,0.45)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:translate-x-7 dark:scale-100 dark:rotate-0 dark:opacity-100">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="currentColor"
            stroke="none"
            className="text-[#F6FAE6] transition-transform duration-500 group-hover:-rotate-12"
          >
            <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
          </svg>
        </span>
      </span>
    </button>
  );
};

export default ThemeToggle;
