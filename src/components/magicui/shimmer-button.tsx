import type { ComponentPropsWithoutRef, CSSProperties } from "react";
import { cn } from "@/lib/utils";

interface ShimmerButtonProps extends ComponentPropsWithoutRef<"button"> {
  shimmerColor?: string;
  shimmerSize?: string;
  borderRadius?: string;
  shimmerDuration?: string;
  background?: string;
  className?: string;
  children?: React.ReactNode;
}

export const ShimmerButton = ({
  shimmerColor = "#D4EF65",
  shimmerSize = "0.08em",
  shimmerDuration = "2.8s",
  borderRadius = "9999px",
  background = "#12150E",
  className,
  children,
  ...props
}: ShimmerButtonProps) => {
  return (
    <button
      type="button"
      data-cursor="lock"
      style={
        {
          "--spread": "90deg",
          "--shimmer-color": shimmerColor,
          "--radius": borderRadius,
          "--speed": shimmerDuration,
          "--cut": shimmerSize,
          "--bg": background,
        } as CSSProperties
      }
      className={cn(
        "group relative z-0 flex cursor-pointer items-center justify-center overflow-hidden [border-radius:var(--radius)] border border-primary/40 px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-foreground [background:var(--bg)] transform-gpu transition-transform duration-150 ease-out active:scale-[0.97]",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "-z-30 blur-[2px]",
          "[container-type:size] absolute inset-0 overflow-visible",
        )}
      >
        <div className="animate-shimmer-slide absolute inset-0 h-[100cqh] [aspect-ratio:1] [border-radius:0] [mask:none]">
          <div className="animate-spin-around absolute -inset-full w-auto rotate-0 [background:conic-gradient(from_calc(270deg-(var(--spread)*0.5)),transparent_0,var(--shimmer-color)_var(--spread),transparent_var(--spread))]" />
        </div>
      </div>
      {children}
      <div
        className={cn(
          "inset-0 absolute size-full rounded-[inherit] shadow-[inset_0_-6px_12px_rgba(212,239,101,0.12)]",
          "transform-gpu transition-all duration-300 ease-in-out group-hover:shadow-[inset_0_-4px_14px_rgba(212,239,101,0.28)]",
        )}
      />
      <div className="absolute [inset:var(--cut)] -z-20 [border-radius:var(--radius)] [background:var(--bg)]" />
    </button>
  );
};
