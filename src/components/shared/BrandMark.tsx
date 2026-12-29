import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  withLabel?: boolean;
  subtitle?: string;
}

const SIZE_MAP = {
  sm: "size-7",
  md: "size-7 sm:size-8",
  lg: "size-11",
};

export const BrandMark = ({
  className,
  size = "md",
  withLabel = false,
  subtitle,
}: BrandMarkProps) => {
  return (
    <div className={cn("inline-flex items-center gap-2 sm:gap-2.5", className)}>
      <div
        className={cn(
          "border-primary/40 bg-card relative flex shrink-0 items-center justify-center rounded-xl border shadow-xs",
          SIZE_MAP[size],
        )}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="size-[76%]"
        >
          <path
            d="M32 5L55 18.2V45.8L32 59L9 45.8V18.2L32 5Z"
            className="fill-background stroke-primary"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M25 54.5L32 59L39 54.5"
            stroke="#F5B83D"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M32 18C27.6 18 24 21.6 24 26C24 29.2 25.9 32 28.6 33.3V45L32 48L35.4 45V41H38.6V37.6H35.4V33.3C38.1 32 40 29.2 40 26C40 21.6 36.4 18 32 18ZM32 22.5C33.9 22.5 35.5 24.1 35.5 26C35.5 27.9 33.9 29.5 32 29.5C30.1 29.5 28.5 27.9 28.5 26C28.5 24.1 30.1 22.5 32 22.5Z"
            className="fill-primary"
          />
        </svg>
      </div>
      {withLabel && (
        <div className="min-w-0">
          <span className="font-heading block truncate text-sm font-bold tracking-tight sm:text-base">
            Key<span className="text-primary">Stack</span>
          </span>
          {subtitle && (
            <span className="text-muted-foreground block truncate font-mono text-[10px] tracking-wider uppercase">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
