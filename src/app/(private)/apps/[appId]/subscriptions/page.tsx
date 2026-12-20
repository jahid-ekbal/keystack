import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { SubscriptionsClient } from "@/components/features/apps/SubscriptionsClient";
import { requireAppAccess } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";

export const dynamic = "force-dynamic";

const AppSubscriptionsPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const subs = await prisma.subscription.findMany({
    where: { appId },
    orderBy: { level: "asc" },
    include: {
      _count: {
        select: { licenses: true, endUserSubscriptions: true },
      },
    },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Subscriptions"
        description="Define multi-tier subscription levels (Basic, Pro, VIP, Beta) for licenses and protected file access."
      />
      <SubscriptionsClient
        appId={appId}
        subscriptions={subs.map((s) => ({
          id: s.id,
          name: s.name,
          level: s.level,
          description: s.description,
          licensesCount: s._count.licenses,
          usersCount: s._count.endUserSubscriptions,
        }))}
      />
    </div>
  );
};

export default AppSubscriptionsPage;
