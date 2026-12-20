"use client";

import { SidebarTrigger } from "@/components/shadcnui/sidebar";
import { Separator } from "@/components/shadcnui/separator";
import { StatusBadge } from "@/components/shared/StatusBadge";
import ThemeToggleButton from "./ThemeToggleButton";

interface DashboardTopbarProps {
  role: "admin" | "user";
}

export const DashboardTopbar = ({ role }: DashboardTopbarProps) => {
  return (
    <header className="border-border bg-background/85 sticky top-0 z-30 flex h-14 w-full shrink-0 items-center justify-between border-b px-4 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <SidebarTrigger aria-label="Toggle sidebar" />
        <Separator orientation="vertical" className="h-5" />
        <span className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
          {role === "admin" ? "Platform Administration" : "Developer Console"}
        </span>
      </div>
      <div className="flex items-center gap-2.5">
        <StatusBadge status={role} label={role === "admin" ? "Admin" : "User"} />
        <ThemeToggleButton />
      </div>
    </header>
  );
};
