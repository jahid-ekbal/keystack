import Link from "next/link";
import { KeyRound } from "lucide-react";

export const PublicFooter = () => {
  return (
    <footer className="border-border bg-background/50 border-t">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm sm:flex-row">
        <div className="flex items-center gap-2">
          <KeyRound className="text-primary size-4" />
          <span className="font-medium">KeyStack</span>
          <span className="text-muted-foreground">
            Open-source software licensing platform (MIT)
          </span>
        </div>
        <div className="text-muted-foreground flex items-center gap-5">
          <Link href="/docs" className="hover:text-foreground transition-colors">
            API Reference
          </Link>
          <Link
            href="/api/openapi.json"
            target="_blank"
            className="hover:text-foreground transition-colors"
          >
            OpenAPI JSON
          </Link>
          <Link href="/login" className="hover:text-foreground transition-colors">
            Sign In
          </Link>
        </div>
      </div>
    </footer>
  );
};
