import type { LayoutProps } from "@/lib/types";
import { SidebarInset, SidebarProvider } from "@/components/shadcnui/sidebar";
import { DashboardSidebar } from "@/components/Layout/DashboardSidebar";
import { DashboardTopbar } from "@/components/Layout/DashboardTopbar";
import { MobileBottomNav } from "@/components/Layout/MobileBottomNav";
import { requireSession } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

const PrivateLayout = async ({ children }: LayoutProps) => {
  const session = await requireSession();
  const role: "admin" | "user" =
    session.user.role === "admin" ? "admin" : "user";
  const uid = (session.user as { uid?: string }).uid ?? "";
  const username = (session.user as { username?: string | null }).username ?? null;

  return (
    <SidebarProvider defaultOpen={true} className="w-full">
      <DashboardSidebar
        user={{
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          username,
          uid,
          role,
          image: session.user.image,
        }}
      />
      <SidebarInset className="flex min-h-dvh w-full min-w-0 flex-1 flex-col">
        <DashboardTopbar role={role} />
        <div className="flex w-full min-w-0 flex-1 flex-col p-4 pb-24 sm:p-6 md:pb-6">
          {children}
        </div>
        <MobileBottomNav role={role} />
      </SidebarInset>
    </SidebarProvider>
  );
};

export default PrivateLayout;
