import type { LucideIcon } from "lucide-react";
import { BorderBeam } from "@/components/magicui/border-beam";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { cn } from "@/lib/utils";

interface VireoStatCardProps {
  label: string;
  value: number;
  suffix?: string;
  badgeText?: string;
  icon: LucideIcon;
  tone?: "lime" | "amber";
  beam?: boolean;
  className?: string;
}

export const VireoStatCard = ({
  label,
  value,
  suffix,
  badgeText,
  icon: Icon,
  tone = "lime",
  beam = false,
  className,
}: VireoStatCardProps) => {
  return (
    <Card
      className={cn(
        "border-border bg-card/95 relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border transition-colors hover:border-primary/40",
        tone === "amber" ? "vireo-glow-amber" : "vireo-glow-card",
        className,
      )}
    >
      {beam && <BorderBeam size={72} duration={9} />}
      <CardHeader className="flex flex-row items-center justify-between pb-1">
        <CardTitle className="text-muted-foreground font-mono text-[11px] font-medium tracking-wider uppercase">
          {label}
        </CardTitle>
        <div className="border-primary/25 bg-primary/10 text-primary flex size-8 items-center justify-center rounded-xl border">
          <Icon className="size-4" />
        </div>
      </CardHeader>
      <CardContent className="pt-1">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1">
            <span className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              <NumberTicker value={value} />
            </span>
            {suffix && (
              <span className="text-muted-foreground font-heading text-sm font-medium">
                {suffix}
              </span>
            )}
          </div>
          {badgeText && (
            <span className="bg-primary/15 text-primary rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold">
              {badgeText}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
