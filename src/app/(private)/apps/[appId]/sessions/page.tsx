import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { SessionsClient } from "@/components/features/apps/SessionsClient";
import { requireAppAccess } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";

export const dynamic = "force-dynamic";

const AppSessionsPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const sessions = await prisma.appSession.findMany({
    where: { appId, expiresAt: { gt: new Date() } },
    orderBy: { lastHeartbeatAt: "desc" },
    take: 200,
    include: { endUser: { select: { username: true } } },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Live Sessions"
        description="Monitor active /api/1.3 client sessions and revoke access instantly."
      />
      <SessionsClient
        appId={appId}
        sessions={sessions.map((s) => ({
          id: s.id,
          username: s.endUser?.username ?? null,
          ip: s.ip,
          hwid: s.hwid,
          version: s.version,
          validated: s.validated,
          lastHeartbeatAt: s.lastHeartbeatAt.toISOString(),
          expiresAt: s.expiresAt.toISOString(),
        }))}
      />
    </div>
  );
};

export default AppSessionsPage;
