import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { SecurityClient } from "@/components/features/apps/SecurityClient";
import { requireAppAccess } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";

export const dynamic = "force-dynamic";

const AppSecurityPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const [blacklist, whitelist, hashes] = await Promise.all([
    prisma.blacklistEntry.findMany({ where: { appId }, orderBy: { createdAt: "desc" } }),
    prisma.ipWhitelistEntry.findMany({ where: { appId }, orderBy: { createdAt: "desc" } }),
    prisma.binaryHash.findMany({ where: { appId }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Security & Anti-Piracy"
        description="Manage blacklists, IP whitelists, SHA-256 binary allowlists, and Ed25519 keys."
      />
      <SecurityClient
        appId={appId}
        ed25519Enabled={access.app.ed25519Enabled}
        ed25519PublicKey={access.app.ed25519PublicKey}
        blacklist={blacklist.map((b) => ({
          id: b.id,
          type: b.type,
          value: b.value,
          reason: b.reason,
        }))}
        whitelist={whitelist.map((w) => ({
          id: w.id,
          ipCidr: w.ipCidr,
          note: w.note,
        }))}
        hashes={hashes.map((h) => ({
          id: h.id,
          sha256: h.sha256,
          label: h.label,
          version: h.version,
        }))}
      />
    </div>
  );
};

export default AppSecurityPage;
