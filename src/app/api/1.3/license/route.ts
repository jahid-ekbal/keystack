import crypto from "node:crypto";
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
  const key = typeof body.parsed.key === "string" ? body.parsed.key.trim() : "";
  const hwid =
    typeof body.parsed.hwid === "string" ? body.parsed.hwid.trim() : null;

  if (!sessionid || !key) {
    return apiJson(
      { success: false, message: "Missing required fields: sessionid, key." },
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
    username: key,
    countryCode,
  });
  if (bw.blocked) {
    return apiJson(
      { success: false, message: bw.message || "Access blocked." },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  const license = await prisma.license.findUnique({
    where: { appId_key: { appId: app.id, key } },
    include: {
      subscription: true,
      usedByEndUser: {
        include: {
          subscriptions: { include: { subscription: true } },
          devices: true,
        },
      },
    },
  });

  if (!license) {
    return apiJson(
      { success: false, message: "Invalid license key." },
      { status: 404, ed25519PrivateKeyPem, nonce },
    );
  }

  if (
    license.status === "banned" ||
    license.status === "paused" ||
    license.status === "expired"
  ) {
    return apiJson(
      { success: false, message: `License key is ${license.status}.` },
      { status: 403, ed25519PrivateKeyPem, nonce },
    );
  }

  const now = new Date();
  let endUser = license.usedByEndUser;

  if (!endUser) {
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

    const expiresAt = addLicenseDuration(
      now,
      license.durationValue,
      license.durationUnit,
    );
    const randomPassword = await hashPasswordArgon2(
      crypto.randomBytes(24).toString("base64url"),
    );

    endUser = await prisma.$transaction(async (tx) => {
      const created = await tx.endUser.create({
        data: {
          appId: app.id,
          username: key,
          passwordHash: randomPassword,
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
          devices: true,
        },
      });

      await tx.license.update({
        where: { id: license.id },
        data: {
          status: "used",
          usedByEndUserId: created.id,
          usedAt: now,
          expiresAt,
        },
      });

      if (hwid && app.multiDeviceEnabled) {
        await tx.endUserDevice.create({
          data: {
            appId: app.id,
            endUserId: created.id,
            licenseId: license.id,
            hwid,
          },
        });
      }

      return created;
    });

    if (app.outboundWebhooksEnabled) {
      void dispatchOutboundWebhooks({
        appId: app.id,
        event: "license.activated",
        data: {
          key: license.key,
          hwid,
          subscription: license.subscription.name,
        },
      });
    }
  } else {
    if (endUser.banned) {
      return apiJson(
        {
          success: false,
          message: endUser.banReason || "This license account is banned.",
        },
        { status: 403, ed25519PrivateKeyPem, nonce },
      );
    }
    if (endUser.paused) {
      return apiJson(
        { success: false, message: "This license account is paused." },
        { status: 403, ed25519PrivateKeyPem, nonce },
      );
    }
    if (license.expiresAt && license.expiresAt.getTime() <= now.getTime()) {
      await prisma.license.update({
        where: { id: license.id },
        data: { status: "expired" },
      });
      return apiJson(
        { success: false, message: "License key has expired." },
        { status: 403, ed25519PrivateKeyPem, nonce },
      );
    }

    if (license.status === "unused") {
      await prisma.license.update({
        where: { id: license.id },
        data: { status: "used" },
      });
    }

    if (app.hwidLockEnabled && hwid) {
      if (app.multiDeviceEnabled) {
        const exists = endUser.devices.find((d) => d.hwid === hwid);
        if (!exists && endUser.devices.length >= license.maxSeats) {
          return apiJson(
            {
              success: false,
              message: `Seat limit reached (${endUser.devices.length}/${license.maxSeats}).`,
            },
            { status: 403, ed25519PrivateKeyPem, nonce },
          );
        }
        await prisma.endUserDevice.upsert({
          where: { endUserId_hwid: { endUserId: endUser.id, hwid } },
          create: {
            appId: app.id,
            endUserId: endUser.id,
            licenseId: license.id,
            hwid,
          },
          update: { lastSeenAt: now },
        });
      } else if (endUser.hwid && endUser.hwid !== hwid) {
        if (app.outboundWebhooksEnabled) {
          void dispatchOutboundWebhooks({
            appId: app.id,
            event: "hwid.mismatch",
            data: { key: license.key, hwid, ip },
          });
        }
        return apiJson(
          { success: false, message: "HWID mismatch for this license key." },
          { status: 403, ed25519PrivateKeyPem, nonce },
        );
      }
    }

    endUser = await prisma.endUser.update({
      where: { id: endUser.id },
      data: {
        hwid: endUser.hwid ?? hwid,
        ip,
        countryCode: countryCode ?? endUser.countryCode,
        lastLoginAt: now,
      },
      include: {
        subscriptions: { include: { subscription: true } },
        devices: true,
      },
    });
  }

  await prisma.appSession.update({
    where: { id: appSession.id },
    data: {
      endUserId: endUser.id,
      validated: true,
      hwid: hwid ?? appSession.hwid,
      ip,
      lastHeartbeatAt: now,
      expiresAt: new Date(
        now.getTime() + app.sessionDurationMinutes * 60 * 1000,
      ),
    },
  });

  await recordAppAudit({
    appId: app.id,
    endUserId: endUser.id,
    event: "license.login",
    ip,
    hwid,
    metadata: { key: license.key },
    retentionDays: app.logRetentionDays,
  });

  return apiJson(
    {
      success: true,
      message: "License validated.",
      info: formatEndUserInfo(endUser),
    },
    { ed25519PrivateKeyPem, nonce },
  );
};
