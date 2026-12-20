import { PageHeader } from "@/components/shared/PageHeader";
import { AdminUsersClient } from "@/components/features/admin/AdminUsersClient";
import { requireAdmin } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Users | KeyStack",
};

const AdminUsersPage = async () => {
  const session = await requireAdmin();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { applications: true } } },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="User Management"
        description="Reset passwords directly, ban/unban accounts, create users, and manage roles (strictly admin or user)."
      />
      <AdminUsersClient
        currentAdminId={session.user.id}
        users={users.map((u) => ({
          id: u.id,
          uid: u.uid,
          name: u.name,
          email: u.email,
          username: u.username,
          role: u.role,
          banned: u.banned,
          appsCount: u._count.applications,
          createdAt: u.createdAt.toISOString(),
        }))}
      />
    </div>
  );
};

export default AdminUsersPage;
