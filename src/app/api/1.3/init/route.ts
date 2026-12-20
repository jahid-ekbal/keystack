import {
  parseV13Body,
  recordAppAudit,
  verifyAppRequest,
} from "@/lib/api/v13-pipeline";
import { generateSessionToken, sha256Hex } from "@/lib/crypto/secrets";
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

  const check = await verifyAppRequest(req, body.rawBody, body.parsed, {
    requireVersion: true,
    requireBinaryHash: true,
  });
  if (!check.ok) return check.response;

  const { app, ed25519PrivateKeyPem, ip, nonce } = check.ctx;
  const sessionToken = generateSessionToken();
  const expiresAt = new Date(
    Date.now() + app.sessionDurationMinutes * 60 * 1000,
  );
  const ver = typeof body.parsed.ver === "string" ? body.parsed.ver.trim() : null;
  const hwid = typeof body.parsed.hwid === "string" ? body.parsed.hwid.trim() : null;

  await prisma.appSession.create({
    data: {
      appId: app.id,
      tokenHash: sha256Hex(sessionToken),
      ip,
      hwid,
      version: ver,
      validated: false,
      expiresAt,
    },
  });

  await recordAppAudit({
    appId: app.id,
    event: "session.init",
    ip,
    hwid,
    metadata: { version: ver },
    retentionDays: app.logRetentionDays,
  });

  return apiJson(
    {
      success: true,
      message: "Initialized",
      sessionid: sessionToken,
      appinfo: {
        name: app.name,
        ownerid: app.ownerUid,
        version: app.version,
        ed25519PublicKey: app.ed25519Enabled ? app.ed25519PublicKey : null,
        features: {
          ed25519: app.ed25519Enabled,
          offlineLicense: app.offlineLicEnabled,
          multiDevice: app.multiDeviceEnabled,
          binaryHashCheck: app.binaryHashCheckEnabled,
          featureFlags: app.featureFlagsEnabled,
          outboundWebhooks: app.outboundWebhooksEnabled,
        },
      },
    },
    { ed25519PrivateKeyPem, nonce },
  );
};
