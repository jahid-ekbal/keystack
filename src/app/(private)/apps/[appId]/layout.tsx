import { notFound } from "next/navigation";
import { AppStoreSync } from "@/components/Providers/AppStoreSync";
import { requireAppAccess } from "@/lib/auth/guards";
import type { LayoutProps } from "@/lib/types";

export const dynamic = "force-dynamic";

const AppLayout = async ({
  children,
  params,
}: LayoutProps & { params: Promise<{ appId: string }> }) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) {
    notFound();
  }

  const { app } = access;
  return (
    <>
      <AppStoreSync
        app={{
          id: app.id,
          name: app.name,
          ownerUid: app.ownerUid,
          version: app.version,
          paused: app.paused,
          ed25519Enabled: app.ed25519Enabled,
          offlineLicEnabled: app.offlineLicEnabled,
          multiDeviceEnabled: app.multiDeviceEnabled,
          binaryHashCheckEnabled: app.binaryHashCheckEnabled,
          featureFlagsEnabled: app.featureFlagsEnabled,
          outboundWebhooksEnabled: app.outboundWebhooksEnabled,
        }}
      />
      <div className="w-full min-w-0 flex-1">{children}</div>
    </>
  );
};

export default AppLayout;
