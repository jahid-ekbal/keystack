import { addHours } from "date-fns";
import {
  parseV13Body,
  recordAppAudit,
  verifyAppRequest,
} from "@/lib/api/v13-pipeline";
import { decryptSecret } from "@/lib/crypto/encryption";
import { createSignedOfflineLicense } from "@/lib/crypto/offline-lic";
import prisma from "@/lib/dbClient/prisma";
import { apiJson } from "@/lib/utils/api-response";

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
  if (!app.offlineLicEnabled || !app.ed25519PrivateKeyEncrypted) {
    return apiJson(
      {
        success: false,
        message: "Offline licensing (.lic) is not enabled for this application.",
      },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  const key = typeof body.parsed.key === "string" ? body.parsed.key.trim() : "";
  const hwid =
    typeof body.parsed.hwid === "string" ? body.parsed.hwid.trim() : null;
  if (!key) {
    return apiJson(
      { success: false, message: "Missing license key." },
      { status: 400, ed25519PrivateKeyPem, nonce },
    );
  }

  const license = await prisma.license.findUnique({
    where: { appId_key: { appId: app.id, key } },
    include: { subscription: true, usedByEndUser: true },
  });
  if (!license) {
    return apiJson(
      { success: false, message: "License key not found." },
      { status: 404, ed25519PrivateKeyPem, nonce },
    );
  }
  if (
    license.status === "banned" ||
    license.status === "paused" ||
    license.status === "expired"
  ) {
    return apiJson(
      { success: false, message: `License is ${license.status}.` },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  const privateKeyPem = decryptSecret(app.ed25519PrivateKeyEncrypted);
  const now = new Date();
  const offlineValidUntil = addHours(now, app.offlineGraceHours);

  const signedLic = createSignedOfflineLicense(
    {
      format: "keystack-lic-v1",
      appName: app.name,
      ownerUid: app.ownerUid,
      licenseKey: license.key,
      subscription: license.subscription.name,
      subscriptionLevel: license.subscription.level,
      hwid: hwid ?? license.usedByEndUser?.hwid ?? null,
      maxSeats: license.maxSeats,
      issuedAt: now.toISOString(),
      expiresAt: license.expiresAt?.toISOString() ?? null,
      offlineGraceHours: app.offlineGraceHours,
      offlineValidUntil: offlineValidUntil.toISOString(),
    },
    privateKeyPem,
  );

  await recordAppAudit({
    appId: app.id,
    endUserId: license.usedByEndUserId,
    event: "offline_license.issued",
    ip,
    hwid,
    metadata: { key: license.key },
    retentionDays: app.logRetentionDays,
  });

  return apiJson(
    {
      success: true,
      message: "Signed offline license generated.",
      filename: `${app.slug}-${license.key.slice(0, 8)}.lic`,
      publicKey: app.ed25519PublicKey,
      license: signedLic,
    },
    { ed25519PrivateKeyPem, nonce },
  );
};
