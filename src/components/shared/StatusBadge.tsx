import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  active:
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  unused:
    "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
  used:
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  enabled:
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  success:
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  paused:
    "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  expired:
    "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30",
  disabled:
    "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30",
  banned:
    "bg-destructive/15 text-destructive border-destructive/30",
  failed:
    "bg-destructive/15 text-destructive border-destructive/30",
  revoked:
    "bg-destructive/15 text-destructive border-destructive/30",
  admin:
    "bg-primary/15 text-primary border-primary/30",
  user:
    "bg-secondary text-secondary-foreground border-border",
};

interface StatusBadgeProps {
  status: string;
  label?: string;
  className?: string;
}

export const StatusBadge = ({ status, label, className }: StatusBadgeProps) => {
  const normalized = status.toLowerCase();
  const style =
    STATUS_STYLES[normalized] ??
    "bg-muted text-muted-foreground border-border";
  const text = label ?? status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        style,
        className,
      )}
    >
      {text}
    </span>
  );
};
