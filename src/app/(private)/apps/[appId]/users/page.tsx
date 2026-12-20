import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { EndUsersClient } from "@/components/features/apps/EndUsersClient";
import { requireAppAccess } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";

export const dynamic = "force-dynamic";

const AppEndUsersPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const [subscriptions, users] = await Promise.all([
    prisma.subscription.findMany({ where: { appId }, orderBy: { level: "asc" } }),
    prisma.endUser.findMany({
      where: { appId },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        subscriptions: { include: { subscription: true } },
        _count: { select: { devices: true } },
      },
    }),
  ]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="End Users"
        description="Manage desktop/client users, HWID resets, floating seats, Argon2id passwords, bans, and bulk time extensions."
      />
      <EndUsersClient
        appId={appId}
        subscriptions={subscriptions.map((s) => ({ id: s.id, name: s.name }))}
        users={users.map((u) => ({
          id: u.id,
          username: u.username,
          hwid: u.hwid,
          ip: u.ip,
          banned: u.banned,
          paused: u.paused,
          subscriptions: u.subscriptions.map((s) => s.subscription.name),
          devicesCount: u._count.devices,
          lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
        }))}
      />
    </div>
  );
};

export default AppEndUsersPage;
