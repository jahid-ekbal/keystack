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
  if (!app.featureFlagsEnabled) {
    return apiJson(
      {
        success: false,
        message: "Remote feature flags are not enabled for this application.",
      },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  const sessionid =
    typeof body.parsed.sessionid === "string"
      ? body.parsed.sessionid.trim()
      : "";
  if (sessionid) {
    const valid = await validateAppSession({
      appId: app.id,
      sessionToken: sessionid,
    });
    if (!valid) {
      return apiJson(
        { success: false, message: "Invalid sessionid." },
        { status: 401, ed25519PrivateKeyPem, nonce },
      );
    }
  }

  const flags = await prisma.featureFlag.findMany({
    where: { appId: app.id },
    orderBy: { key: "asc" },
  });

  const mapped: Record<
    string,
    {
      enabled: boolean;
      killSwitch: boolean;
      minVersion: string | null;
      payload: unknown;
    }
  > = {};

  for (const flag of flags) {
    mapped[flag.key] = {
      enabled: flag.killSwitch ? false : flag.enabled,
      killSwitch: flag.killSwitch,
      minVersion: flag.minVersion,
      payload: flag.payload,
    };
  }

  return apiJson(
    {
      success: true,
      appVersion: app.version,
      paused: app.paused,
      flags: mapped,
    },
    { ed25519PrivateKeyPem, nonce },
  );
};
