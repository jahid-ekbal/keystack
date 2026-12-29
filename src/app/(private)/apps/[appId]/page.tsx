import { notFound } from "next/navigation";
import { Activity, FileArchive, KeyRound, ShieldCheck, Users } from "lucide-react";
import { Badge } from "@/components/shadcnui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { CopyButton } from "@/components/shared/CopyButton";
import { PageHeader } from "@/components/shared/PageHeader";
import { SecretField } from "@/components/shared/SecretField";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { VireoStatCard } from "@/components/shared/VireoStatCard";
import { requireAppAccess } from "@/lib/auth/guards";
import { decryptSecret } from "@/lib/crypto/encryption";
import prisma from "@/lib/dbClient/prisma";
import { clientEnv } from "@/lib/env/clientEnv";
import { formatDateTime } from "@/lib/utils/formatDate";
import { PauseToggleButton } from "@/components/features/apps/PauseToggleButton";

export const dynamic = "force-dynamic";

const AppOverviewPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const { app } = access;
  const plainSecret = decryptSecret(app.secretEncrypted);
  const apiEndpoint = `${clientEnv.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/api/1.3`;

  const [licensesCount, unusedCount, endUsersCount, activeSessions, filesCount] =
    await Promise.all([
      prisma.license.count({ where: { appId } }),
      prisma.license.count({ where: { appId, status: "unused" } }),
      prisma.endUser.count({ where: { appId } }),
      prisma.appSession.count({
        where: { appId, expiresAt: { gt: new Date() } },
      }),
      prisma.protectedFile.count({ where: { appId } }),
    ]);

  const modules = [
    { label: "Ed25519 + Anti-Replay", enabled: app.ed25519Enabled },
    { label: "Offline .lic", enabled: app.offlineLicEnabled },
    { label: "Multi-Device Seats", enabled: app.multiDeviceEnabled },
    { label: "SHA-256 Binary Check", enabled: app.binaryHashCheckEnabled },
    { label: "Feature Flags", enabled: app.featureFlagsEnabled },
    { label: "Outbound Webhooks", enabled: app.outboundWebhooksEnabled },
  ];

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title={app.name}
        description={`Version ${app.version} / Owner UID ${app.ownerUid} / Created ${formatDateTime(app.createdAt)}`}
        badge={<StatusBadge status={app.paused ? "paused" : "active"} />}
        actions={<PauseToggleButton appId={app.id} paused={app.paused} />}
      />

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <VireoStatCard
          label="Licenses"
          value={licensesCount}
          badgeText={`${unusedCount} UNUSED`}
          icon={KeyRound}
          beam
        />
        <VireoStatCard
          label="End Users"
          value={endUsersCount}
          badgeText="ACCOUNTS"
          icon={Users}
          tone="amber"
        />
        <VireoStatCard
          label="Active Sessions"
          value={activeSessions}
          badgeText="LIVE"
          icon={Activity}
        />
        <VireoStatCard
          label="Protected Files"
          value={filesCount}
          badgeText="B2 VAULT"
          icon={FileArchive}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="vireo-glow-card flex h-full flex-col justify-between rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base">API Credentials</CardTitle>
            <CardDescription>
              Use these values in your client SDK or the API & SDKs tab in the sidebar.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: "Application Name", copyLabel: "App Name", value: app.name },
              { label: "Owner ID (UID)", copyLabel: "Owner ID", value: app.ownerUid },
              { label: "API Endpoint", copyLabel: "API Endpoint", value: apiEndpoint },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <span className="text-muted-foreground text-xs uppercase">
                  {item.label}
                </span>
                <div className="border-border bg-background/60 flex items-center justify-between rounded-xl border px-3 py-2">
                  <code className="truncate font-mono text-xs">{item.value}</code>
                  <CopyButton value={item.value} label={item.copyLabel} />
                </div>
              </div>
            ))}
            <div className="space-y-1">
              <span className="text-muted-foreground text-xs uppercase">Secret Key</span>
              <SecretField value={plainSecret} label="Secret Key" />
            </div>
          </CardContent>
        </Card>

        <Card className="vireo-glow-amber flex h-full flex-col justify-between rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base">Security & Optional Modules</CardTitle>
            <CardDescription>
              Toggle modules anytime inside App Settings in the sidebar.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {modules.map((m) => (
              <div
                key={m.label}
                className="border-border bg-background/50 flex items-center justify-between rounded-xl border px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className={`size-4 ${m.enabled ? "text-primary" : "text-muted-foreground"}`}
                  />
                  <span className="text-sm">{m.label}</span>
                </div>
                <Badge variant={m.enabled ? "default" : "outline"}>
                  {m.enabled ? "ON" : "OFF"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AppOverviewPage;
