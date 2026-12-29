import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcnui/card";

export interface AllocationSegment {
  label: string;
  count: number;
  color: string;
}

interface LicenseDonutRingProps {
  title: string;
  description?: string;
  centerValue: number | string;
  centerLabel?: string;
  segments: AllocationSegment[];
}

export const LicenseDonutRing = ({
  title,
  description,
  centerValue,
  centerLabel = "Total",
  segments,
}: LicenseDonutRingProps) => {
  const total = segments.reduce((acc, s) => acc + s.count, 0);
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const nonZero = segments.filter((s) => s.count > 0);
  const gapSize = nonZero.length > 1 ? 6 : 0;

  const arcs = nonZero.reduce<
    Array<{
      label: string;
      count: number;
      color: string;
      dashLength: number;
      offset: number;
      pct: number;
      nextAcc: number;
    }>
  >((acc, seg) => {
    const prevOffset = acc.length > 0 ? acc[acc.length - 1].nextAcc : 0;
    const fraction = total > 0 ? seg.count / total : 0;
    const rawLength = fraction * circumference;
    const dashLength = Math.max(4, rawLength - gapSize);
    acc.push({
      ...seg,
      dashLength,
      offset: -prevOffset,
      pct: total > 0 ? Math.round(fraction * 100) : 0,
      nextAcc: prevOffset + rawLength,
    });
    return acc;
  }, []);

  return (
    <Card className="vireo-glow-card flex flex-col justify-between rounded-2xl">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-5 pt-2 sm:flex-row sm:justify-between">
        <div className="relative flex size-32 shrink-0 items-center justify-center">
          <svg viewBox="0 0 124 124" className="size-full -rotate-90">
            <circle
              cx="62"
              cy="62"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-muted/70"
              strokeWidth="12"
            />
            {arcs.map((arc) => (
              <circle
                key={arc.label}
                cx="62"
                cy="62"
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={`${arc.dashLength} ${circumference}`}
                strokeDashoffset={arc.offset}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-heading text-2xl font-bold tabular-nums">
              {centerValue}
            </span>
            <span className="text-muted-foreground font-mono text-[9px] tracking-wider uppercase">
              {centerLabel}
            </span>
          </div>
        </div>

        <div className="w-full flex-1 space-y-2">
          {segments.map((seg) => (
            <div
              key={seg.label}
              className="border-border/60 flex items-center justify-between gap-2 border-b pb-1.5 text-xs last:border-0 last:pb-0"
            >
              <div className="flex items-center gap-2">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-muted-foreground">{seg.label}</span>
              </div>
              <span className="font-mono font-semibold tabular-nums">{seg.count}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
