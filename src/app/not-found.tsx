import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { buttonVariants } from "@/components/shadcnui/button";

const NotFound = () => {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <div className="border-border bg-card w-full max-w-md space-y-4 rounded-2xl border p-8 shadow-sm">
        <div className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-xl">
          <ShieldAlert className="size-6" />
        </div>
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <p className="text-muted-foreground text-sm">
          The page or resource you requested does not exist or has been moved.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className={buttonVariants({ variant: "default", size: "sm" })}
          >
            Back to Home
          </Link>
          <Link
            href="/docs"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            API Docs
          </Link>
        </div>
      </div>
    </main>
  );
};

export default NotFound;
