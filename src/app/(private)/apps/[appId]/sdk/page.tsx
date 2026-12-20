import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { ApiDocsClient } from "@/components/features/docs/ApiDocsClient";
import { requireAppAccess } from "@/lib/auth/guards";
import { decryptSecret } from "@/lib/crypto/encryption";
import { clientEnv } from "@/lib/env/clientEnv";

export const dynamic = "force-dynamic";

const AppSdkPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const { app } = access;
  const plainSecret = decryptSecret(app.secretEncrypted);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title={`API Playground & SDKs (${app.name})`}
        description="Pre-filled with this application's credentials for live testing and copy-paste integration."
      />
      <ApiDocsClient
        baseUrl={clientEnv.NEXT_PUBLIC_APP_URL}
        prefill={{
          appName: app.name,
          ownerId: app.ownerUid,
          secret: plainSecret,
          version: app.version,
        }}
      />
    </div>
  );
};

export default AppSdkPage;
