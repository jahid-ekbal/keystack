import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { FeatureFlagsClient } from "@/components/features/apps/FeatureFlagsClient";
import { requireAppAccess } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";

export const dynamic = "force-dynamic";

const AppFlagsPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const flags = await prisma.featureFlag.findMany({
    where: { appId },
    orderBy: { key: "asc" },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Feature Flags & Kill-Switch"
        description="Toggle remote client features dynamically via POST /api/1.3/flags."
      />
      <FeatureFlagsClient
        appId={appId}
        featureFlagsEnabled={access.app.featureFlagsEnabled}
        flags={flags.map((f) => ({
          id: f.id,
          key: f.key,
          enabled: f.enabled,
          killSwitch: f.killSwitch,
          description: f.description,
          minVersion: f.minVersion,
          payloadJson: f.payload ? JSON.stringify(f.payload) : null,
        }))}
      />
    </div>
  );
};

export default AppFlagsPage;
