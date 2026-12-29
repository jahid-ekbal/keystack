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
}

export const BentoGrid = ({ children, className, ...props }: BentoGridProps) => {
  return (
    <div
      className={cn(
        "grid w-full auto-rows-[15.5rem] grid-cols-1 gap-4 md:grid-cols-3",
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
  ...props
}: BentoCardProps) => {
  return (
    <div
      className={cn(
        "group relative col-span-1 flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-colors hover:border-primary/40",
        className,
      )}
      {...props}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {background}
      </div>
      <div className="relative z-10 flex h-full flex-col justify-end gap-2 p-6">
        <div className="flex flex-col gap-1.5 transition-transform duration-300 group-hover:-translate-y-1">
          <div className="bg-primary/10 text-primary mb-1 flex size-10 items-center justify-center rounded-lg border border-primary/20">
            <Icon className="size-5" />
          </div>
          <h3 className="text-foreground text-lg font-semibold">{name}</h3>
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
                "h-auto p-0 text-sm",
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
