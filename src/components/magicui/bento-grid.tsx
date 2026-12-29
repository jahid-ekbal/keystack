import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/shadcnui/button";
import { cn } from "@/lib/utils";

interface BentoGridProps extends ComponentPropsWithoutRef<"div"> {
  children: ReactNode;
  className?: string;
}

interface BentoCardProps extends ComponentPropsWithoutRef<"div"> {
  name: string;
  className: string;
  background: ReactNode;
  Icon: React.ElementType;
  description: string;
  href?: string;
  cta?: string;
  tone?: "lime" | "amber";
}

export const BentoGrid = ({ children, className, ...props }: BentoGridProps) => {
  return (
    <div
      className={cn(
        "grid w-full auto-rows-[16rem] grid-cols-1 gap-4 md:grid-cols-3",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const BentoCard = ({
  name,
  className,
  background,
  Icon,
  description,
  href,
  cta,
  tone = "lime",
  ...props
}: BentoCardProps) => {
  return (
    <div
      data-cursor="lock"
      className={cn(
        "group border-border bg-card/90 hover:border-primary/45 relative col-span-1 flex h-full flex-col justify-between overflow-hidden rounded-2xl border shadow-xs transition-all duration-300",
        tone === "amber" ? "vireo-glow-amber" : "vireo-glow-card",
        className,
      )}
      {...props}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {background}
      </div>
      <div className="relative z-10 flex h-full flex-col justify-end gap-2 p-6">
        <div className="flex flex-col gap-1.5 transition-transform duration-300 ease-out group-hover:-translate-y-1">
          <div className="border-primary/25 bg-primary/12 text-primary mb-1 flex size-10 items-center justify-center rounded-xl border shadow-[0_0_20px_var(--vireo-glow)]">
            <Icon className="size-5" />
          </div>
          <h3 className="font-heading text-foreground text-lg font-semibold tracking-tight">
            {name}
          </h3>
          <p className="text-muted-foreground max-w-lg text-sm leading-relaxed">
            {description}
          </p>
        </div>
        {href && cta && (
          <div className="pt-2">
            <Link
              href={href as never}
              className={cn(
                buttonVariants({ variant: "link", size: "sm" }),
                "h-auto p-0 text-sm font-semibold",
              )}
            >
              {cta}
              <ArrowRightIcon className="ml-1 size-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
