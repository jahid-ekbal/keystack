import {
  checkBlacklistAndWhitelist,
  dispatchOutboundWebhooks,
  formatEndUserInfo,
  parseV13Body,
  recordAppAudit,
  validateAppSession,
  verifyAppRequest,
} from "@/lib/api/v13-pipeline";
import { hashPasswordArgon2 } from "@/lib/auth/argon2";
import prisma from "@/lib/dbClient/prisma";
import { apiJson } from "@/lib/utils/api-response";
import { addLicenseDuration } from "@/lib/utils/duration";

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

  const { app, ed25519PrivateKeyPem, ip, countryCode, nonce } = check.ctx;
  const sessionid =
    typeof body.parsed.sessionid === "string" ?
      body.parsed.sessionid.trim()
    : "";
  const username =
    typeof body.parsed.username === "string" ? body.parsed.username.trim() : "";
  const pass = typeof body.parsed.pass === "string" ? body.parsed.pass : "";
  const key = typeof body.parsed.key === "string" ? body.parsed.key.trim() : "";
  const hwid =
    typeof body.parsed.hwid === "string" ? body.parsed.hwid.trim() : null;

  if (!sessionid || !username || !pass || !key) {
    return apiJson(
      {
        success: false,
        message: "Missing required fields: sessionid, username, pass, key.",
      },
      { status: 400, ed25519PrivateKeyPem, nonce },
    );
  }

  if (app.hwidLockEnabled && !hwid) {
    return apiJson(
      { success: false, message: "Missing required field: hwid." },
      { status: 400, ed25519PrivateKeyPem, nonce },
    );
  }

  const appSession = await validateAppSession({
    appId: app.id,
    sessionToken: sessionid,
  });
  if (!appSession) {
    return apiJson(
      { success: false, message: "Invalid or expired sessionid." },
      { status: 401, ed25519PrivateKeyPem, nonce },
    );
  }

  const bw = await checkBlacklistAndWhitelist({
    appId: app.id,
    ip,
    hwid,
    username,
    countryCode,
  });
  if (bw.blocked) {
    return apiJson(
      { success: false, message: bw.message || "Access blocked." },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  const existingUser = await prisma.endUser.findUnique({
    where: { appId_username: { appId: app.id, username } },
    select: { id: true },
  });
  if (existingUser) {
    return apiJson(
      { success: false, message: "Username is already taken." },
      { status: 409, ed25519PrivateKeyPem, nonce },
    );
  }

  const license = await prisma.license.findUnique({
    where: { appId_key: { appId: app.id, key } },
    include: { subscription: true },
  });
  if (!license) {
    return apiJson(
      { success: false, message: "License key not found." },
      { status: 404, ed25519PrivateKeyPem, nonce },
    );
  }
  if (license.status !== "unused") {
    return apiJson(
      { success: false, message: `License key is ${license.status}.` },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  if (license.isTrial && hwid) {
    const priorTrial = await prisma.endUser.findFirst({
      where: { appId: app.id, hwid, isTrialUsed: true },
      select: { id: true },
    });
    if (priorTrial) {
      return apiJson(
        {
          success: false,
          message: "A free trial has already been used on this device.",
        },
        { status: 403, ed25519PrivateKeyPem, nonce },
      );
    }
  }

  const now = new Date();
  const expiresAt = addLicenseDuration(
    now,
    license.durationValue,
    license.durationUnit,
  );
  const passwordHash = await hashPasswordArgon2(pass);

  const createdUser = await prisma.$transaction(async (tx) => {
    const user = await tx.endUser.create({
      data: {
        appId: app.id,
        username,
        passwordHash,
        hwid,
        ip,
        countryCode,
        isTrialUsed: license.isTrial,
        lastLoginAt: now,
        subscriptions: {
          create: {
            subscriptionId: license.subscriptionId,
            expiresAt,
          },
        },
      },
      include: {
        subscriptions: { include: { subscription: true } },
      },
    });

    await tx.license.update({
      where: { id: license.id },
      data: {
        status: "used",
        usedByEndUserId: user.id,
        usedAt: now,
        expiresAt,
      },
    });

    if (hwid && app.multiDeviceEnabled) {
      await tx.endUserDevice.create({
        data: {
          appId: app.id,
          endUserId: user.id,
          licenseId: license.id,
          hwid,
        },
      });
    }

    await tx.appSession.update({
      where: { id: appSession.id },
      data: {
        endUserId: user.id,
        validated: true,
        hwid: hwid ?? appSession.hwid,
        ip,
        lastHeartbeatAt: now,
        expiresAt: new Date(
          now.getTime() + app.sessionDurationMinutes * 60 * 1000,
        ),
      },
    });

    return user;
  });

  await recordAppAudit({
    appId: app.id,
    endUserId: createdUser.id,
    event: "user.registered",
    ip,
    hwid,
    metadata: {
      licenseKey: license.key,
      subscription: license.subscription.name,
    },
    retentionDays: app.logRetentionDays,
  });

  if (app.outboundWebhooksEnabled) {
    void dispatchOutboundWebhooks({
      appId: app.id,
      event: "license.activated",
      data: {
        username: createdUser.username,
        key: license.key,
        subscription: license.subscription.name,
        hwid,
      },
    });
    void dispatchOutboundWebhooks({
      appId: app.id,
      event: "user.registered",
      data: { username: createdUser.username, ip, hwid },
    });
  }

  return apiJson(
    {
      success: true,
      message: "Registered successfully.",
      info: formatEndUserInfo(createdUser),
    },
    { status: 201, ed25519PrivateKeyPem, nonce },
  );
};
