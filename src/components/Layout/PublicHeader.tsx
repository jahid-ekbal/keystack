import Link from "next/link";
import { KeyRound } from "lucide-react";
import { buttonVariants } from "@/components/shadcnui/button";
import { getServerSession } from "@/lib/auth/guards";
import { cn } from "@/lib/utils";
import ThemeToggleButton from "./ThemeToggleButton";

export const PublicHeader = async () => {
  const session = await getServerSession();
  const dashboardHref =
    session?.user.role === "admin" ? "/admin" : "/dashboard";

  return (
    <header
      className="border-border/80 bg-background/80 sticky top-0 right-0 left-0 z-50 border-b backdrop-blur-md"
      aria-label="public-header"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg shadow-xs">
            <KeyRound className="size-4" />
          </div>
          <span className="font-heading text-base font-semibold tracking-tight sm:text-lg">
            KeyStack
          </span>
        </Link>

        <nav className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <Link
            href="/docs"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "px-2 text-xs sm:px-2.5 sm:text-sm",
            )}
          >
            <span className="sm:hidden">Docs</span>
            <span className="hidden sm:inline">API Docs</span>
          </Link>
          <ThemeToggleButton />
          {session ? (
            <Link
              href={dashboardHref as never}
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "px-2.5 text-xs sm:px-3 sm:text-sm",
              )}
            >
              <span className="sm:hidden">Console</span>
              <span className="hidden sm:inline">Open Console</span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "px-2.5 text-xs sm:px-3 sm:text-sm",
                )}
              >
                Login
              </Link>
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: "default", size: "sm" }),
                  "px-2.5 text-xs sm:px-3 sm:text-sm",
                )}
              >
                Get Started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};
