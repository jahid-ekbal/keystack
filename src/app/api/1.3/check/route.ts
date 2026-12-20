import {
  formatEndUserInfo,
  parseV13Body,
  validateAppSession,
  verifyAppRequest,
} from "@/lib/api/v13-pipeline";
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
    skipPauseCheck: false,
  });
  if (!check.ok) return check.response;

  const { app, ed25519PrivateKeyPem, nonce } = check.ctx;
  const sessionid =
    typeof body.parsed.sessionid === "string"
      ? body.parsed.sessionid.trim()
      : "";
  if (!sessionid) {
    return apiJson(
      { success: false, message: "Missing sessionid." },
      { status: 400, ed25519PrivateKeyPem, nonce },
    );
  }

  const session = await validateAppSession({
    appId: app.id,
    sessionToken: sessionid,
  });
  if (!session) {
    return apiJson(
      { success: false, message: "Session is invalid or expired." },
      { status: 401, ed25519PrivateKeyPem, nonce },
    );
  }

  if (session.endUser) {
    if (session.endUser.banned) {
      await prisma.appSession.delete({ where: { id: session.id } }).catch(() => {});
      return apiJson(
        {
          success: false,
          message: session.endUser.banReason || "Account banned.",
        },
        { status: 403, ed25519PrivateKeyPem, nonce },
      );
    }
    if (session.endUser.paused) {
      return apiJson(
        { success: false, message: "Account paused." },
        { status: 403, ed25519PrivateKeyPem, nonce },
      );
    }
  }

  await prisma.appSession.update({
    where: { id: session.id },
    data: { lastHeartbeatAt: new Date() },
  });

  return apiJson(
    {
      success: true,
      message: "Session is valid.",
      validated: session.validated,
      expiresAt: session.expiresAt.toISOString(),
      info: session.endUser ? formatEndUserInfo(session.endUser) : null,
    },
    { ed25519PrivateKeyPem, nonce },
  );
};
