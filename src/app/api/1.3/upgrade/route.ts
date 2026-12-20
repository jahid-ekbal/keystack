import {
  dispatchOutboundWebhooks,
  formatEndUserInfo,
  parseV13Body,
  recordAppAudit,
  verifyAppRequest,
} from "@/lib/api/v13-pipeline";
import prisma from "@/lib/dbClient/prisma";
import { apiJson } from "@/lib/utils/api-response";
import { extendDate } from "@/lib/utils/duration";

export const runtime = "nodejs";

export const POST = async (req: Request) => {
  const body = await parseV13Body(req);
  if (!body) {
    return apiJson(
      { success: false, message: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const check = await verifyAppRequest(req, body.rawBody, body.parsed);
  if (!check.ok) return check.response;

  const { app, ed25519PrivateKeyPem, ip, nonce } = check.ctx;
  const username =
    typeof body.parsed.username === "string" ? body.parsed.username.trim() : "";
  const key = typeof body.parsed.key === "string" ? body.parsed.key.trim() : "";

  if (!username || !key) {
    return apiJson(
      { success: false, message: "Missing required fields: username, key." },
      { status: 400, ed25519PrivateKeyPem, nonce },
    );
  }

  const endUser = await prisma.endUser.findUnique({
    where: { appId_username: { appId: app.id, username } },
    include: { subscriptions: true },
  });
  if (!endUser) {
    return apiJson(
      { success: false, message: "User not found." },
      { status: 404, ed25519PrivateKeyPem, nonce },
    );
  }

  const license = await prisma.license.findUnique({
    where: { appId_key: { appId: app.id, key } },
    include: { subscription: true },
  });
  if (!license || license.status !== "unused") {
    return apiJson(
      { success: false, message: "Invalid or already used license key." },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  const existingSub = endUser.subscriptions.find(
    (s) => s.subscriptionId === license.subscriptionId,
  );
  const newExpiry = extendDate(
    existingSub?.expiresAt ?? null,
    license.durationValue,
    license.durationUnit,
  );

  const updated = await prisma.$transaction(async (tx) => {
    await tx.endUserSubscription.upsert({
      where: {
        endUserId_subscriptionId: {
          endUserId: endUser.id,
          subscriptionId: license.subscriptionId,
        },
      },
      create: {
        endUserId: endUser.id,
        subscriptionId: license.subscriptionId,
        expiresAt: newExpiry,
      },
      update: { expiresAt: newExpiry },
    });

    await tx.license.update({
      where: { id: license.id },
      data: {
        status: "used",
        usedByEndUserId: endUser.id,
        usedAt: new Date(),
        expiresAt: newExpiry,
      },
    });

    return await tx.endUser.findUniqueOrThrow({
      where: { id: endUser.id },
      include: { subscriptions: { include: { subscription: true } } },
    });
  });

  await recordAppAudit({
    appId: app.id,
    endUserId: updated.id,
    event: "license.upgraded",
    ip,
    metadata: { key: license.key, subscription: license.subscription.name },
    retentionDays: app.logRetentionDays,
  });

  if (app.outboundWebhooksEnabled) {
    void dispatchOutboundWebhooks({
      appId: app.id,
      event: "license.upgraded",
      data: {
        username: updated.username,
        key: license.key,
        subscription: license.subscription.name,
        expiresAt: newExpiry?.toISOString() ?? "lifetime",
      },
    });
  }

  return apiJson(
    {
      success: true,
      message: "Subscription upgraded successfully.",
      info: formatEndUserInfo(updated),
    },
    { ed25519PrivateKeyPem, nonce },
  );
};
