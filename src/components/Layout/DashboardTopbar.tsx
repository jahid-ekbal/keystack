"use client";

import { usePathname } from "next/navigation";
import { SidebarTrigger } from "@/components/shadcnui/sidebar";
import { Separator } from "@/components/shadcnui/separator";
import { StatusBadge } from "@/components/shared/StatusBadge";
import ThemeToggleButton from "./ThemeToggleButton";

interface DashboardTopbarProps {
  role: "admin" | "user";
}

const resolveSectionTitle = (pathname: string): string => {
  if (pathname.startsWith("/admin")) return "Platform Administration";
  if (pathname === "/apps/new") return "Create Application";
  if (pathname.startsWith("/apps/")) return "Application Console";
  if (pathname === "/apps") return "Applications";
  if (pathname.startsWith("/profile") || pathname.startsWith("/settings")) {
    return "Account Settings";
  }
  return "Developer Console";
};

export const DashboardTopbar = ({ role }: DashboardTopbarProps) => {
  const pathname = usePathname();
  const sectionTitle = resolveSectionTitle(pathname);

  return (
    <header className="border-border bg-background/80 sticky top-0 z-30 flex h-14 w-full shrink-0 items-center justify-between border-b px-4 backdrop-blur-xl">
      <div className="flex min-w-0 items-center gap-3">
        <SidebarTrigger aria-label="Toggle sidebar" />
        <Separator orientation="vertical" className="h-5" />
        <span className="text-muted-foreground truncate font-mono text-xs font-medium uppercase tracking-wider">
          {sectionTitle}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2.5">
        <StatusBadge status={role} label={role === "admin" ? "Admin" : "User"} />
        <ThemeToggleButton />
      </div>
    </header>
  );
};
