"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AppWindow,
  Code2,
  FileArchive,
  Flag,
  KeyRound,
  LayoutDashboard,
  LogOut,
  ScrollText,
  Settings,
  Shield,
  ShieldCheck,
  Sliders,
  Tags,
  User,
  Users,
  Webhook,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/shadcnui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/shadcnui/avatar";
import { Button } from "@/components/shadcnui/button";
import { BrandMark } from "@/components/shared/BrandMark";
import { signOut } from "@/lib/auth/auth-client";
import { getInitials } from "@/lib/utils";
import { useAppStore } from "@/stores/useAppStore";

interface DashboardSidebarProps {
  user: {
    id: string;
    name: string;
    email: string;
    username?: string | null;
    uid: string;
    role: "admin" | "user";
    image?: string | null;
  };
}

export const DashboardSidebar = ({ user }: DashboardSidebarProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const activeApp = useAppStore((s) => s.activeApp);

  const isInAppRoute = pathname.startsWith("/apps/") && pathname !== "/apps/new";
  const matchedAppId = isInAppRoute ? pathname.split("/")[2] : null;
  const currentAppId = matchedAppId || activeApp?.id || null;

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  const isActive = (href: string, exact = false) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const mainNav = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/apps", label: "Applications", icon: AppWindow, exact: true },
  ];

  const accountNav = [
    { href: "/profile", label: "Profile", icon: User },
    { href: "/settings", label: "Security", icon: ShieldCheck },
  ];

  const adminNav = [
    { href: "/admin", label: "Overview", icon: Shield, exact: true },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/apps", label: "All Apps", icon: AppWindow },
    { href: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
    { href: "/admin/settings", label: "Instance Settings", icon: Sliders },
  ];

  const appNav = currentAppId
    ? [
        { href: `/apps/${currentAppId}`, label: "App Overview", icon: LayoutDashboard, exact: true },
        { href: `/apps/${currentAppId}/licenses`, label: "Licenses", icon: KeyRound },
        { href: `/apps/${currentAppId}/subscriptions`, label: "Subscriptions", icon: Tags },
        { href: `/apps/${currentAppId}/users`, label: "End Users", icon: Users },
        { href: `/apps/${currentAppId}/sessions`, label: "Sessions", icon: Activity },
        { href: `/apps/${currentAppId}/security`, label: "Security", icon: Shield },
        { href: `/apps/${currentAppId}/variables`, label: "Variables", icon: Sliders },
        { href: `/apps/${currentAppId}/flags`, label: "Feature Flags", icon: Flag },
        { href: `/apps/${currentAppId}/files`, label: "Files (B2)", icon: FileArchive },
        { href: `/apps/${currentAppId}/webhooks`, label: "Webhooks", icon: Webhook },
        { href: `/apps/${currentAppId}/logs`, label: "Logs", icon: ScrollText },
        { href: `/apps/${currentAppId}/sdk`, label: "API & SDKs", icon: Code2 },
        { href: `/apps/${currentAppId}/settings`, label: "App Settings", icon: Settings },
      ]
    : [];

  return (
    <Sidebar collapsible="icon" className="border-sidebar-border border-r">
      <SidebarHeader className="border-sidebar-border border-b px-3 py-3">
        <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
          <BrandMark size="md" />
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="font-heading truncate text-sm font-bold leading-tight">
              Key<span className="text-primary">Stack</span>
            </p>
            <p className="text-muted-foreground truncate font-mono text-[11px]">
              UID {user.uid}
            </p>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNav.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    isActive={isActive(item.href, item.exact)}
                    tooltip={item.label}
                    className="data-active:border-primary/25 data-active:bg-primary/14 data-active:text-primary rounded-xl border border-transparent"
                    render={<Link href={item.href as never} />}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {matchedAppId && (
          <>
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel className="truncate">
                {activeApp?.id === matchedAppId ? activeApp.name : "Application"}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {appNav.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={isActive(item.href, item.exact)}
                        tooltip={item.label}
                        className="data-active:border-primary/25 data-active:bg-primary/14 data-active:text-primary rounded-xl border border-transparent"
                        render={<Link href={item.href as never} />}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}

        {user.role === "admin" && (
          <>
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel>Admin Panel</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {adminNav.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={isActive(item.href, item.exact)}
                        tooltip={item.label}
                        className="data-active:border-primary/25 data-active:bg-primary/14 data-active:text-primary rounded-xl border border-transparent"
                        render={<Link href={item.href as never} />}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}

        <SidebarSeparator />
        <SidebarGroup>
          <SidebarGroupLabel>Account</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {accountNav.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    isActive={isActive(item.href)}
                    tooltip={item.label}
                    className="data-active:border-primary/25 data-active:bg-primary/14 data-active:text-primary rounded-xl border border-transparent"
                    render={<Link href={item.href as never} />}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-sidebar-border border-t p-3">
        <div className="flex items-center gap-2.5 group-data-[collapsible=icon]:justify-center">
          <Avatar className="border-primary/30 size-8 shrink-0 border">
            {user.image && <AvatarImage src={user.image} alt={user.name} />}
            <AvatarFallback className="bg-primary/15 text-primary text-xs font-semibold">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-xs font-medium">{user.name}</p>
            <p className="text-muted-foreground truncate text-[11px]">
              {user.role === "admin" ? "Administrator" : `@${user.username || user.uid}`}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Sign out"
            onClick={handleSignOut}
            className="shrink-0 group-data-[collapsible=icon]:hidden"
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
};
