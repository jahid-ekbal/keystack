import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { AppSettingsClient } from "@/components/features/apps/AppSettingsClient";
import { requireAppAccess } from "@/lib/auth/guards";
import { decryptSecret } from "@/lib/crypto/encryption";

export const dynamic = "force-dynamic";

const AppSettingsPage = async ({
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
        title="App Settings"
        description="Configure version enforcement, optional modules, secret rotation, and deletion."
      />
      <AppSettingsClient
        appId={app.id}
        initialSecret={plainSecret}
        initialValues={{
          name: app.name,
          version: app.version,
          paused: app.paused,
          pauseMessage: app.pauseMessage ?? "",
          autoUpdateUrl: app.autoUpdateUrl ?? "",
          hwidLockEnabled: app.hwidLockEnabled,
          hwidResetCooldownHours: app.hwidResetCooldownHours,
          maxSeatsDefault: app.maxSeatsDefault,
          sessionDurationMinutes: app.sessionDurationMinutes,
          logRetentionDays:
            app.logRetentionDays === 7 || app.logRetentionDays === 30
              ? app.logRetentionDays
              : 14,
          ed25519Enabled: app.ed25519Enabled,
          antiReplayWindowSec: app.antiReplayWindowSec,
          offlineLicEnabled: app.offlineLicEnabled,
          offlineGraceHours: app.offlineGraceHours,
          multiDeviceEnabled: app.multiDeviceEnabled,
          binaryHashCheckEnabled: app.binaryHashCheckEnabled,
          featureFlagsEnabled: app.featureFlagsEnabled,
          outboundWebhooksEnabled: app.outboundWebhooksEnabled,
        }}
      />
    </div>
  );
};

export default AppSettingsPage;
