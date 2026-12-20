"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/shadcnui/button";

interface RouteErrorFallbackProps {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
  backHref?: string;
  backLabel?: string;
}

export const RouteErrorFallback = ({
  error,
  reset,
  title = "Unable to load this section",
  backHref = "/dashboard",
  backLabel = "Back to Dashboard",
}: RouteErrorFallbackProps) => {
  useEffect(() => {
    console.error("Route error boundary caught:", error);
  }, [error]);

  return (
    <div className="flex w-full flex-1 items-center justify-center p-6">
      <div className="border-border bg-card w-full max-w-lg space-y-4 rounded-xl border p-6 text-center">
        <div className="bg-destructive/10 text-destructive mx-auto flex size-12 items-center justify-center rounded-xl">
          <AlertTriangle className="size-6" />
        </div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-muted-foreground text-sm">
          {error.message || "Something went wrong while rendering this view."}
        </p>
        {error.digest && (
          <p className="text-muted-foreground font-mono text-xs">
            Reference: {error.digest}
          </p>
        )}
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button type="button" size="sm" onClick={reset}>
            <RotateCcw className="size-4" />
            <span>Retry</span>
          </Button>
          <Link
            href={backHref as never}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {backLabel}
          </Link>
        </div>
      </div>
    </div>
  );
};
