"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonVariants } from "@/components/shadcnui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

interface PublicHeaderNavProps {
  signedIn: boolean;
  dashboardHref: string;
}

export const PublicHeaderNav = ({
  signedIn,
  dashboardHref,
}: PublicHeaderNavProps) => {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isLogin = pathname === "/login";
  const isRegister = pathname === "/register";
  const isDocs = pathname === "/docs";

  // Omit navigation items already exposed on the active route surface
  const showDocsLink = !isHome && !isDocs;
  const showAuthButtons = !isLogin && !isRegister;
  const showGetStarted = showAuthButtons && !isHome;

  return (
    <nav className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
      {showDocsLink && (
        <Link
          href="/docs"
          data-cursor="lock"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "h-7 px-2 text-xs sm:h-8 sm:px-3.5 sm:text-sm",
          )}
        >
          <span className="sm:hidden">Docs</span>
          <span className="hidden sm:inline">API Docs</span>
        </Link>
      )}
      <ThemeToggle />
      {signedIn ? (
        <Link
          href={dashboardHref as never}
          data-cursor="lock"
          className={cn(
            buttonVariants({ variant: "default", size: "sm" }),
            "h-7 px-2.5 text-xs sm:h-8 sm:px-4 sm:text-sm",
          )}
        >
          <span className="sm:hidden">Console</span>
          <span className="hidden sm:inline">Open Console</span>
        </Link>
      ) : (
        showAuthButtons && (
          <>
            <Link
              href="/login"
              data-cursor="lock"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-7 px-2.5 text-xs sm:h-8 sm:px-4 sm:text-sm",
              )}
            >
              Login
            </Link>
            {showGetStarted && (
              <Link
                href="/register"
                data-cursor="lock"
                className={cn(
                  buttonVariants({ variant: "default", size: "sm" }),
                  "h-7 px-2.5 text-xs sm:h-8 sm:px-4 sm:text-sm",
                )}
              >
                Get Started
              </Link>
            )}
          </>
        )
      )}
    </nav>
  );
};
