import type { LayoutProps } from "@/lib/types";
import { requireAdmin } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

const AdminLayout = async ({ children }: LayoutProps) => {
  await requireAdmin();
  return <div className="w-full min-w-0 flex-1">{children}</div>;
};

export default AdminLayout;
