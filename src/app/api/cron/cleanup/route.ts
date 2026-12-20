import { NextResponse } from "next/server";
import { constantTimeEqual } from "@/lib/crypto/secrets";
import prisma from "@/lib/dbClient/prisma";
import { serverEnv } from "@/lib/env/serverEnv";

export const runtime = "nodejs";

export const POST = async (req: Request) => {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : req.headers.get("x-cron-secret")?.trim() ?? "";

  if (!token || !constantTimeEqual(token, serverEnv.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const setting = await prisma.instanceSetting.findUnique({
    where: { id: "default" },
  });
  const defaultDays = setting?.defaultLogRetentionDays ?? 14;
  const platformCutoff = new Date(
    Date.now() - defaultDays * 24 * 60 * 60 * 1000,
  );

  const apps = await prisma.application.findMany({
    select: { id: true, logRetentionDays: true },
  });

  let appLogsDeleted = 0;
  for (const app of apps) {
    const cutoff = new Date(
      Date.now() - app.logRetentionDays * 24 * 60 * 60 * 1000,
    );
    const res = await prisma.appAuditLog.deleteMany({
      where: { appId: app.id, createdAt: { lt: cutoff } },
    });
    appLogsDeleted += res.count;
  }

  const [
    platformLogs,
    expiredNonces,
    expiredRateBuckets,
    expiredAppSessions,
    oldDeliveries,
  ] = await Promise.all([
    prisma.platformAuditLog.deleteMany({
      where: { createdAt: { lt: platformCutoff } },
    }),
    prisma.apiNonce.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.rateLimitBucket.deleteMany({ where: { resetAt: { lt: now } } }),
    prisma.appSession.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.webhookDelivery.deleteMany({
      where: { createdAt: { lt: platformCutoff } },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    deleted: {
      appLogs: appLogsDeleted,
      platformLogs: platformLogs.count,
      nonces: expiredNonces.count,
      rateBuckets: expiredRateBuckets.count,
      expiredAppSessions: expiredAppSessions.count,
      webhookDeliveries: oldDeliveries.count,
    },
  });
};
