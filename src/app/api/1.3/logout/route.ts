import { parseV13Body, verifyAppRequest } from "@/lib/api/v13-pipeline";
import { sha256Hex } from "@/lib/crypto/secrets";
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
    skipPauseCheck: true,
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

  await prisma.appSession.deleteMany({
    where: { appId: app.id, tokenHash: sha256Hex(sessionid) },
  });

  return apiJson(
    { success: true, message: "Logged out successfully." },
    { ed25519PrivateKeyPem, nonce },
  );
};
