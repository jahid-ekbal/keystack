import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { WebhooksClient } from "@/components/features/apps/WebhooksClient";
import { requireAppAccess } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";

export const dynamic = "force-dynamic";

const AppWebhooksPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const [proxyHooks, outboundHooks, deliveries] = await Promise.all([
    prisma.proxyWebhook.findMany({ where: { appId }, orderBy: { createdAt: "desc" } }),
    prisma.outboundWebhook.findMany({ where: { appId }, orderBy: { createdAt: "desc" } }),
    prisma.webhookDelivery.findMany({
      where: { outboundWebhook: { appId } },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { outboundWebhook: { select: { name: true } } },
    }),
  ]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Webhooks"
        description="Hide sensitive endpoints behind server-side proxy webhooks and dispatch HMAC-signed event webhooks."
      />
      <WebhooksClient
        appId={appId}
        outboundEnabled={access.app.outboundWebhooksEnabled}
        proxyHooks={proxyHooks.map((h) => ({
          id: h.id,
          name: h.name,
          method: h.method,
          authenticatedOnly: h.authenticatedOnly,
        }))}
        outboundHooks={outboundHooks.map((h) => ({
          id: h.id,
          name: h.name,
          events: h.events,
          active: h.active,
          maxRetries: h.maxRetries,
        }))}
        deliveries={deliveries.map((d) => ({
          id: d.id,
          webhookName: d.outboundWebhook.name,
          event: d.event,
          statusCode: d.statusCode,
          attempts: d.attempts,
          success: d.success,
          error: d.error,
          createdAt: d.createdAt.toISOString(),
        }))}
      />
    </div>
  );
};

export default AppWebhooksPage;
