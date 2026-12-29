import {
  checkBlacklistAndWhitelist,
  dispatchOutboundWebhooks,
  formatEndUserInfo,
  parseV13Body,
  recordAppAudit,
  validateAppSession,
  verifyAppRequest,
} from "@/lib/api/v13-pipeline";
import { verifyPasswordArgon2 } from "@/lib/auth/argon2";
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
  const hwid =
    typeof body.parsed.hwid === "string" ? body.parsed.hwid.trim() : null;

  if (!sessionid || !username || !pass) {
    return apiJson(
      {
        success: false,
        message: "Missing required fields: sessionid, username, pass.",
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

  const endUser = await prisma.endUser.findUnique({
    where: { appId_username: { appId: app.id, username } },
    include: {
      subscriptions: { include: { subscription: true } },
      devices: true,
      licenses: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  if (!endUser) {
    return apiJson(
      { success: false, message: "Invalid username or password." },
      { status: 401, ed25519PrivateKeyPem, nonce },
    );
  }

  const validPass = await verifyPasswordArgon2(endUser.passwordHash, pass);
  if (!validPass) {
    await recordAppAudit({
      appId: app.id,
      endUserId: endUser.id,
      event: "user.login_failed",
      ip,
      hwid,
      retentionDays: app.logRetentionDays,
    });
    return apiJson(
      { success: false, message: "Invalid username or password." },
      { status: 401, ed25519PrivateKeyPem, nonce },
    );
  }

  if (endUser.banned) {
    return apiJson(
      {
        success: false,
        message: endUser.banReason || "Your account is banned.",
      },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  if (endUser.paused) {
    return apiJson(
      { success: false, message: "Your account is currently paused." },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  const now = Date.now();
  const hasActiveSub = endUser.subscriptions.some(
    (s) => !s.expiresAt || s.expiresAt.getTime() > now,
  );
  if (!hasActiveSub) {
    return apiJson(
      { success: false, message: "No active subscription found." },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  // HWID locking or Multi-Device Floating Seats
  if (app.hwidLockEnabled && hwid) {
    if (app.multiDeviceEnabled) {
      const existingDevice = endUser.devices.find((d) => d.hwid === hwid);
      const maxSeats = endUser.licenses[0]?.maxSeats ?? app.maxSeatsDefault;
      if (!existingDevice && endUser.devices.length >= maxSeats) {
        await recordAppAudit({
          appId: app.id,
          endUserId: endUser.id,
          event: "hwid.seat_limit",
          ip,
          hwid,
          metadata: { activeSeats: endUser.devices.length, maxSeats },
          retentionDays: app.logRetentionDays,
        });
        if (app.outboundWebhooksEnabled) {
          void dispatchOutboundWebhooks({
            appId: app.id,
            event: "hwid.mismatch",
            data: {
              username: endUser.username,
              hwid,
              ip,
              reason: "seat_limit",
            },
          });
        }
        return apiJson(
          {
            success: false,
            message: `Device seat limit reached (${endUser.devices.length}/${maxSeats}).`,
          },
          { status: 403, ed25519PrivateKeyPem, nonce },
        );
      }
      await prisma.endUserDevice.upsert({
        where: { endUserId_hwid: { endUserId: endUser.id, hwid } },
        create: {
          appId: app.id,
          endUserId: endUser.id,
          licenseId: endUser.licenses[0]?.id ?? null,
          hwid,
          deviceLabel:
            typeof body.parsed.deviceLabel === "string" ?
              body.parsed.deviceLabel.slice(0, 80)
            : null,
        },
        update: { lastSeenAt: new Date() },
      });
    } else {
      if (endUser.hwid && endUser.hwid !== hwid) {
        await recordAppAudit({
          appId: app.id,
          endUserId: endUser.id,
          event: "hwid.mismatch",
          ip,
          hwid,
          metadata: { expected: endUser.hwid },
          retentionDays: app.logRetentionDays,
        });
        if (app.outboundWebhooksEnabled) {
          void dispatchOutboundWebhooks({
            appId: app.id,
            event: "hwid.mismatch",
            data: { username: endUser.username, hwid, ip },
          });
        }
        return apiJson(
          {
            success: false,
            message: "HWID does not match. Request a HWID reset.",
          },
          { status: 403, ed25519PrivateKeyPem, nonce },
        );
      }
    }
  }

  const updatedUser = await prisma.endUser.update({
    where: { id: endUser.id },
    data: {
      hwid: endUser.hwid ?? hwid,
      ip,
      countryCode: countryCode ?? endUser.countryCode,
      lastLoginAt: new Date(),
    },
    include: {
      subscriptions: { include: { subscription: true } },
    },
  });

  await prisma.appSession.update({
    where: { tokenHash: sha256Hex(sessionid) },
    data: {
      endUserId: updatedUser.id,
      validated: true,
      hwid: hwid ?? appSession.hwid,
      ip,
      lastHeartbeatAt: new Date(),
      expiresAt: new Date(Date.now() + app.sessionDurationMinutes * 60 * 1000),
    },
  });

  await recordAppAudit({
    appId: app.id,
    endUserId: updatedUser.id,
    event: "user.login",
    ip,
    hwid,
    retentionDays: app.logRetentionDays,
  });

  if (app.outboundWebhooksEnabled) {
    void dispatchOutboundWebhooks({
      appId: app.id,
      event: "user.login",
      data: { username: updatedUser.username, ip, hwid },
    });
  }

  return apiJson(
    {
      success: true,
      message: "Logged in successfully.",
      info: formatEndUserInfo(updatedUser),
    },
    { ed25519PrivateKeyPem, nonce },
  );
};
