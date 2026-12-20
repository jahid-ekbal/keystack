import {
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

  const check = await verifyAppRequest(req, body.rawBody, body.parsed);
  if (!check.ok) return check.response;

  const { app, ed25519PrivateKeyPem, nonce } = check.ctx;
  const scope = body.parsed.scope === "user" ? "user" : "global";
  const varName =
    typeof body.parsed.var === "string" ? body.parsed.var.trim() : "";
  const sessionid =
    typeof body.parsed.sessionid === "string"
      ? body.parsed.sessionid.trim()
      : "";
  const value =
    typeof body.parsed.data === "string" ? body.parsed.data : undefined;

  if (!varName) {
    return apiJson(
      { success: false, message: "Missing variable name (var)." },
      { status: 400, ed25519PrivateKeyPem, nonce },
    );
  }

  if (scope === "user") {
    if (!sessionid) {
      return apiJson(
        { success: false, message: "sessionid is required for user variables." },
        { status: 401, ed25519PrivateKeyPem, nonce },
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

    if (value !== undefined) {
      const saved = await prisma.endUserVariable.upsert({
        where: {
          endUserId_key: { endUserId: session.endUser.id, key: varName },
        },
        create: {
          appId: app.id,
          endUserId: session.endUser.id,
          key: varName,
          value,
        },
        update: { value },
      });
      return apiJson(
        {
          success: true,
          message: "User variable saved.",
          key: saved.key,
          value: saved.value,
        },
        { ed25519PrivateKeyPem, nonce },
      );
    }

    const found = await prisma.endUserVariable.findUnique({
      where: {
        endUserId_key: { endUserId: session.endUser.id, key: varName },
      },
    });
    if (!found) {
      return apiJson(
        { success: false, message: "User variable not found." },
        { status: 404, ed25519PrivateKeyPem, nonce },
      );
    }
    return apiJson(
      {
        success: true,
        key: found.key,
        value: found.value,
      },
      { ed25519PrivateKeyPem, nonce },
    );
  }

  const globalVar = await prisma.appVariable.findUnique({
    where: { appId_key: { appId: app.id, key: varName } },
  });
  if (!globalVar) {
    return apiJson(
      { success: false, message: "Variable not found." },
      { status: 404, ed25519PrivateKeyPem, nonce },
    );
  }
  if (globalVar.authenticatedOnly) {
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

  return apiJson(
    {
      success: true,
      key: globalVar.key,
      value: globalVar.value,
    },
    { ed25519PrivateKeyPem, nonce },
  );
};
