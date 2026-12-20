import Link from "next/link";
import { KeyRound } from "lucide-react";
import { buttonVariants } from "@/components/shadcnui/button";
import { getServerSession } from "@/lib/auth/guards";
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
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg shadow-xs">
            <KeyRound className="size-4" />
          </div>
          <span className="font-heading text-lg font-semibold tracking-tight">
            KeyStack
          </span>
        </Link>

        <nav className="flex items-center gap-3">
          <Link
            href="/docs"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            API Docs
          </Link>
          <ThemeToggleButton />
          {session ? (
            <Link
              href={dashboardHref as never}
              className={buttonVariants({ variant: "default", size: "sm" })}
            >
              Open Console
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Login
              </Link>
              <Link
                href="/register"
                className={buttonVariants({ variant: "default", size: "sm" })}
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
