import {
  parseV13Body,
  recordAppAudit,
  validateAppSession,
  verifyAppRequest,
} from "@/lib/api/v13-pipeline";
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
  const message =
    typeof body.parsed.message === "string"
      ? body.parsed.message.trim().slice(0, 1000)
      : "";
  const pcuser =
    typeof body.parsed.pcuser === "string"
      ? body.parsed.pcuser.trim().slice(0, 80)
      : null;

  if (!message) {
    return apiJson(
      { success: false, message: "Missing log message." },
      { status: 400, ed25519PrivateKeyPem, nonce },
    );
  }

  let endUserId: string | null = null;
  let hwid: string | null =
    typeof body.parsed.hwid === "string" ? body.parsed.hwid.trim() : null;
  if (sessionid) {
    const session = await validateAppSession({
      appId: app.id,
      sessionToken: sessionid,
    });
    if (session) {
      endUserId = session.endUserId;
      hwid = hwid ?? session.hwid;
    }
  }

  await recordAppAudit({
    appId: app.id,
    endUserId,
    event: "client.log",
    ip,
    hwid,
    metadata: { message, pcuser },
    retentionDays: app.logRetentionDays,
  });

  return apiJson(
    { success: true, message: "Log recorded." },
    { ed25519PrivateKeyPem, nonce },
  );
};
