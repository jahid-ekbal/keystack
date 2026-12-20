import { PageHeader } from "@/components/shared/PageHeader";
import { AdminAppsClient } from "@/components/features/admin/AdminAppsClient";
import { requireAdmin } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Applications | KeyStack",
};

const AdminAppsPage = async () => {
  await requireAdmin();
  const apps = await prisma.application.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      owner: { select: { email: true, banned: true } },
      _count: { select: { licenses: true, endUsers: true } },
    },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="All Applications (Moderation)"
        description="Inspect every user's application and remove abusive apps (game cheats, spam, or misuse)."
      />
      <AdminAppsClient
        apps={apps.map((a) => ({
          id: a.id,
          name: a.name,
          ownerUid: a.ownerUid,
          ownerEmail: a.owner.email,
          ownerBanned: a.owner.banned,
          version: a.version,
          paused: a.paused,
          licensesCount: a._count.licenses,
          endUsersCount: a._count.endUsers,
          createdAt: a.createdAt.toISOString(),
        }))}
      />
    </div>
  );
};

export default AdminAppsPage;
