"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { CopyButton } from "./CopyButton";
import { cn } from "@/lib/utils";

interface SecretFieldProps {
  value: string;
  label?: string;
  maskedDisplay?: string;
  className?: string;
}

export const SecretField = ({
  value,
  label = "Secret",
  maskedDisplay,
  className,
}: SecretFieldProps) => {
  const [revealed, setRevealed] = useState(false);

  const defaultMasked =
    value.length <= 12
      ? "•".repeat(Math.max(8, value.length))
      : `${value.slice(0, 6)}${"•".repeat(16)}${value.slice(-4)}`;

  const shown = revealed ? value : (maskedDisplay ?? defaultMasked);

  return (
    <div
      className={cn(
        "border-border bg-muted/40 flex items-center gap-2 rounded-lg border px-3 py-1.5",
        className,
      )}
    >
      <code className="text-foreground min-w-0 flex-1 truncate font-mono text-xs">
        {shown}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={() => setRevealed((prev) => !prev)}
        aria-label={revealed ? `Hide ${label}` : `Reveal ${label}`}
      >
        {revealed ? (
          <EyeOff className="size-3.5" />
        ) : (
          <Eye className="size-3.5" />
        )}
      </Button>
      <CopyButton value={value} label={label} />
    </div>
  );
};
