import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { VariablesClient } from "@/components/features/apps/VariablesClient";
import { requireAppAccess } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";

export const dynamic = "force-dynamic";

const AppVariablesPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const variables = await prisma.appVariable.findMany({
    where: { appId },
    orderBy: { key: "asc" },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Variables"
        description="Server-hosted key-value pairs fetched safely via POST /api/1.3/var."
      />
      <VariablesClient
        appId={appId}
        variables={variables.map((v) => ({
          id: v.id,
          key: v.key,
          value: v.value,
          authenticatedOnly: v.authenticatedOnly,
        }))}
      />
    </div>
  );
};

export default AppVariablesPage;
