"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppWindow, LayoutDashboard, Plus, Shield, ShieldCheck, User } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileBottomNavProps {
  role: "admin" | "user";
}

export const MobileBottomNav = ({ role }: MobileBottomNavProps) => {
  const pathname = usePathname();

  const isActive = (href: string, exact = false) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const leftItems = [
    { href: "/dashboard", label: "Home", icon: LayoutDashboard, exact: true },
    { href: "/apps", label: "Apps", icon: AppWindow, exact: false },
  ];

  const rightItems = [
    role === "admin"
      ? { href: "/admin", label: "Admin", icon: Shield, exact: false }
      : { href: "/profile", label: "Profile", icon: User, exact: false },
    { href: "/settings", label: "Security", icon: ShieldCheck, exact: false },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="border-border bg-card/90 fixed right-3 bottom-3 left-3 z-40 rounded-2xl border px-2 py-1.5 shadow-2xl backdrop-blur-xl md:hidden"
    >
      <div className="grid grid-cols-5 items-center">
        {leftItems.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href as never}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <item.icon className="size-4.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* Raised Vireo-style central circular primary action button */}
        <div className="flex justify-center">
          <Link
            href="/apps/new"
            aria-label="Create Application"
            className="bg-primary text-primary-foreground -mt-5 flex size-12 items-center justify-center rounded-full shadow-[0_0_24px_var(--vireo-glow)] ring-4 ring-background transition-transform active:scale-95"
          >
            <Plus className="size-5 stroke-[2.6]" />
          </Link>
        </div>

        {rightItems.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href as never}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <item.icon className="size-4.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
