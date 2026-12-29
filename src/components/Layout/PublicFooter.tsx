"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/shared/BrandMark";

export const PublicFooter = () => {
  const pathname = usePathname();
  const isDocs = pathname === "/docs";

  return (
    <footer className="border-border bg-card/40 border-t">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm sm:flex-row">
        <div className="flex items-center gap-3">
          <BrandMark size="sm" withLabel />
          <span className="text-muted-foreground text-xs sm:text-sm">
            Open-source software licensing platform (MIT)
          </span>
        </div>
        {!isDocs && (
          <div className="text-muted-foreground flex items-center gap-5 text-xs sm:text-sm">
            <Link
              href="/api/openapi.json"
              target="_blank"
              className="hover:text-primary transition-colors"
            >
              OpenAPI JSON
            </Link>
          </div>
        )}
      </div>
    </footer>
  );
};
