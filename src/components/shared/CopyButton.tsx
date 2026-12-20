"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { toast } from "@/components/shadcnui/toast";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
  size?: "xs" | "sm" | "default" | "icon" | "icon-xs" | "icon-sm";
  variant?: "ghost" | "outline" | "secondary" | "default";
}

export const CopyButton = ({
  value,
  label,
  className,
  size = "icon-xs",
  variant = "ghost",
}: CopyButtonProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.add({
        title: "Copied to clipboard",
        description: label ? `${label} copied.` : "Value copied.",
      });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.add({
        title: "Copy failed",
        description: "Unable to access clipboard.",
      });
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleCopy}
      aria-label={label ? `Copy ${label}` : "Copy"}
      className={cn("shrink-0", className)}
    >
      {copied ? (
        <Check className="size-3.5 text-emerald-500" />
      ) : (
        <Copy className="size-3.5" />
      )}
      {size !== "icon" && size !== "icon-xs" && size !== "icon-sm" && (
        <span>{copied ? "Copied" : (label ?? "Copy")}</span>
      )}
    </Button>
  );
};
