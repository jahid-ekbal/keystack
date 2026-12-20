"use client";

import { useEffect } from "react";
import { buttonVariants } from "@/components/shadcnui/button";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

const GlobalError = ({ error, reset }: GlobalErrorProps) => {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body className="bg-background text-foreground flex min-h-dvh items-center justify-center p-6">
        <div className="border-border bg-card w-full max-w-md space-y-4 rounded-xl border p-6 text-center shadow-lg">
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="text-muted-foreground text-sm">
            {error.message || "An unexpected application error occurred."}
          </p>
          {error.digest && (
            <p className="text-muted-foreground font-mono text-xs">
              Digest: {error.digest}
            </p>
          )}
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={reset}
              className={buttonVariants({ variant: "default", size: "sm" })}
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
};

export default GlobalError;
