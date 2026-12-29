import {
  parseV13Body,
  recordAppAudit,
  validateAppSession,
  verifyAppRequest,
} from "@/lib/api/v13-pipeline";
import { decryptSecret } from "@/lib/crypto/encryption";
import prisma from "@/lib/dbClient/prisma";
import { WebhookBlockedError, safeWebhookFetch } from "@/lib/security/ssrf";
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
  const webname =
    typeof body.parsed.webname === "string" ? body.parsed.webname.trim()
    : typeof body.parsed.webhook === "string" ? body.parsed.webhook.trim()
    : "";
  const sessionid =
    typeof body.parsed.sessionid === "string" ?
      body.parsed.sessionid.trim()
    : "";

  if (!webname) {
    return apiJson(
      { success: false, message: "Missing webhook name (webname)." },
      { status: 400, ed25519PrivateKeyPem, nonce },
    );
  }

  const hook = await prisma.proxyWebhook.findUnique({
    where: { appId_name: { appId: app.id, name: webname } },
  });
  if (!hook) {
    return apiJson(
      { success: false, message: "Proxy webhook not found." },
      { status: 404, ed25519PrivateKeyPem, nonce },
    );
  }

  if (hook.authenticatedOnly) {
    if (!sessionid) {
      return apiJson(
        { success: false, message: "Authenticated session required." },
        { status: 401, ed25519PrivateKeyPem, nonce },
      );
    }
    const session = await validateAppSession({
      appId: app.id,
      sessionToken: sessionid,
      requireValidatedUser: true,
    });
    if (!session) {
      return apiJson(
        { success: false, message: "Invalid or unauthenticated session." },
        { status: 401, ed25519PrivateKeyPem, nonce },
      );
    }
  }

  const targetUrl = decryptSecret(hook.urlEncrypted);
  let defaultHeaders: Record<string, string> = {};
  if (hook.defaultHeadersEncrypted) {
    try {
      defaultHeaders = JSON.parse(decryptSecret(hook.defaultHeadersEncrypted));
    } catch {
      defaultHeaders = {};
    }
  }

  const customHeaders =
    typeof body.parsed.headers === "object" && body.parsed.headers !== null ?
      (body.parsed.headers as Record<string, string>)
    : {};
  const payload = body.parsed.body ?? body.parsed.params ?? null;

  try {
    const res = await safeWebhookFetch({
      url: targetUrl,
      method: hook.method,
      headers: {
        "Content-Type": "application/json",
        ...defaultHeaders,
        ...customHeaders,
      },
      body:
        hook.method === "GET" || hook.method === "DELETE" || payload === null ?
          undefined
        : typeof payload === "string" ? payload
        : JSON.stringify(payload),
      timeoutMs: 8000,
      maxResponseBytes: 64 * 1024,
    });
    const ok = res.statusCode >= 200 && res.statusCode < 300;

    await recordAppAudit({
      appId: app.id,
      event: "webhook.proxied",
      ip,
      metadata: { webhook: hook.name, statusCode: res.statusCode },
      retentionDays: app.logRetentionDays,
    });

    return apiJson(
      {
        success: ok,
        statusCode: res.statusCode,
        response: res.body.slice(0, 8192),
      },
      { status: ok ? 200 : 502, ed25519PrivateKeyPem, nonce },
    );
  } catch (err) {
    if (err instanceof WebhookBlockedError) {
      await recordAppAudit({
        appId: app.id,
        event: "webhook.blocked",
        ip,
        metadata: { webhook: hook.name, code: err.code },
        retentionDays: app.logRetentionDays,
      });
      return apiJson(
        { success: false, message: err.message },
        { status: 403, ed25519PrivateKeyPem, nonce },
      );
    }
    return apiJson(
      {
        success: false,
        message:
          err instanceof Error ?
            err.message
          : "Failed to reach webhook target.",
      },
      { status: 502, ed25519PrivateKeyPem, nonce },
    );
  }
};
