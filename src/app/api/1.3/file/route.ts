import {
  parseV13Body,
  recordAppAudit,
  validateAppSession,
  verifyAppRequest,
} from "@/lib/api/v13-pipeline";
import prisma from "@/lib/dbClient/prisma";
import { getPresignedDownloadUrl, isStorageConfigured } from "@/lib/storage/b2";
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
  const sessionid =
    typeof body.parsed.sessionid === "string"
      ? body.parsed.sessionid.trim()
      : "";
  const fileid =
    typeof body.parsed.fileid === "string" ? body.parsed.fileid.trim() : "";

  if (!sessionid || !fileid) {
    return apiJson(
      { success: false, message: "Missing required fields: sessionid, fileid." },
      { status: 400, ed25519PrivateKeyPem, nonce },
    );
  }

  const session = await validateAppSession({
    appId: app.id,
    sessionToken: sessionid,
    requireValidatedUser: true,
  });
  if (!session || !session.endUser) {
    return apiJson(
      { success: false, message: "Authenticated session required." },
      { status: 401, ed25519PrivateKeyPem, nonce },
    );
  }

  const fileRecord = await prisma.protectedFile.findFirst({
    where: { id: fileid, appId: app.id },
  });
  if (!fileRecord) {
    return apiJson(
      { success: false, message: "File not found." },
      { status: 404, ed25519PrivateKeyPem, nonce },
    );
  }

  const now = Date.now();
  const maxUserLevel = session.endUser.subscriptions
    .filter((s) => !s.expiresAt || s.expiresAt.getTime() > now)
    .reduce((max, s) => Math.max(max, s.subscription.level), 0);

  if (maxUserLevel < fileRecord.minSubLevel) {
    return apiJson(
      {
        success: false,
        message: `Requires subscription level ${fileRecord.minSubLevel} or higher.`,
      },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  if (!isStorageConfigured()) {
    return apiJson(
      { success: false, message: "Object storage is not configured." },
      { status: 503, ed25519PrivateKeyPem, nonce },
    );
  }

  const downloadUrl = await getPresignedDownloadUrl({
    key: fileRecord.b2Key,
    fileName: fileRecord.name,
    expiresInSeconds: 120,
  });

  await prisma.protectedFile.update({
    where: { id: fileRecord.id },
    data: { downloadCount: { increment: 1 } },
  });

  await recordAppAudit({
    appId: app.id,
    endUserId: session.endUser.id,
    event: "file.downloaded",
    ip,
    metadata: { fileId: fileRecord.id, fileName: fileRecord.name },
    retentionDays: app.logRetentionDays,
  });

  return apiJson(
    {
      success: true,
      file: {
        id: fileRecord.id,
        name: fileRecord.name,
        sizeBytes: fileRecord.sizeBytes,
        sha256: fileRecord.sha256,
        downloadUrl,
        expiresInSeconds: 120,
      },
    },
    { ed25519PrivateKeyPem, nonce },
  );
};
