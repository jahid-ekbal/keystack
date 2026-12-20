import { PageHeader } from "@/components/shared/PageHeader";
import { SecuritySettingsClient } from "@/components/features/profile/SecuritySettingsClient";
import { requireSession } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Security Settings | KeyStack",
};

const SecuritySettingsPage = async () => {
  const session = await requireSession();
  const [user, sessions, passkeys] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: session.user.id },
      select: { twoFactorEnabled: true },
    }),
    prisma.session.findMany({
      where: { userId: session.user.id, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.passkey.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Security & Sessions"
        description="Configure TOTP two-factor authentication, WebAuthn passkeys, and active browser sessions."
      />
      <SecuritySettingsClient
        twoFactorEnabled={user.twoFactorEnabled}
        currentSessionToken={session.session.token}
        sessions={sessions.map((s) => ({
          id: s.id,
          token: s.token,
          ipAddress: s.ipAddress,
          userAgent: s.userAgent,
          createdAt: s.createdAt.toISOString(),
          expiresAt: s.expiresAt.toISOString(),
        }))}
        passkeys={passkeys.map((pk) => ({
          id: pk.id,
          name: pk.name,
          deviceType: pk.deviceType,
          createdAt: pk.createdAt?.toISOString() ?? null,
        }))}
      />
    </div>
  );
};

export default SecuritySettingsPage;
