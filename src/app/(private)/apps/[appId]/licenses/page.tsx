import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { LicensesClient } from "@/components/features/apps/LicensesClient";
import { requireAppAccess } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";

export const dynamic = "force-dynamic";

const AppLicensesPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const [subscriptions, licenses] = await Promise.all([
    prisma.subscription.findMany({
      where: { appId },
      orderBy: { level: "asc" },
    }),
    prisma.license.findMany({
      where: { appId },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        subscription: { select: { name: true } },
        usedByEndUser: { select: { username: true } },
      },
    }),
  ]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Licenses"
        description="Generate custom-masked license keys, manage statuses, export CSV/TXT, or sign offline .lic files."
      />
      <LicensesClient
        appId={appId}
        multiDeviceEnabled={access.app.multiDeviceEnabled}
        offlineLicEnabled={access.app.offlineLicEnabled}
        subscriptions={subscriptions.map((s) => ({
          id: s.id,
          name: s.name,
          level: s.level,
        }))}
        licenses={licenses.map((l) => ({
          id: l.id,
          key: l.key,
          durationValue: l.durationValue,
          durationUnit: l.durationUnit,
          maxSeats: l.maxSeats,
          status: l.status,
          isTrial: l.isTrial,
          note: l.note,
          subscriptionName: l.subscription.name,
          usedByUsername: l.usedByEndUser?.username ?? null,
          expiresAt: l.expiresAt?.toISOString() ?? null,
          createdAt: l.createdAt.toISOString(),
        }))}
      />
    </div>
  );
};

export default AppLicensesPage;
