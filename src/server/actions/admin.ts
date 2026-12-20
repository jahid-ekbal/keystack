"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { invalidateAppCache } from "@/lib/api/v13-pipeline";
import { hashPasswordArgon2 } from "@/lib/auth/argon2";
import { getAdminOrThrow, recordPlatformAudit } from "@/lib/auth/guards";
import { generateUniqueUid } from "@/lib/auth/uid";
import prisma from "@/lib/dbClient/prisma";
import {
  adminCreateUserSchema,
  adminResetPasswordSchema,
  instanceSettingsSchema,
} from "@/lib/zodSchema";

export const adminCreateUserAction = async (raw: unknown) => {
  const session = await getAdminOrThrow();
  const parsed = adminCreateUserSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid user details.",
    };
  }

  const email = parsed.data.email.trim().toLowerCase();
  const username = parsed.data.username.trim().toLowerCase();
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
    select: { id: true },
  });
  if (existing) {
    return {
      ok: false as const,
      error: "A user with that email or username already exists.",
    };
  }

  const userId = crypto.randomUUID();
  const uid = await generateUniqueUid();
  const passwordHash = await hashPasswordArgon2(parsed.data.password);

  await prisma.user.create({
    data: {
      id: userId,
      name: parsed.data.name,
      email,
      emailVerified: true,
      username,
      displayUsername: parsed.data.username,
      uid,
      role: parsed.data.role,
      accounts: {
        create: {
          id: crypto.randomUUID(),
          accountId: userId,
          providerId: "credential",
          password: passwordHash,
        },
      },
    },
  });

  await recordPlatformAudit({
    actorId: session.user.id,
    action: "admin.user_created",
    targetType: "user",
    targetId: userId,
    metadata: { email, role: parsed.data.role, uid },
  });

  revalidatePath("/admin/users");
  return { ok: true as const, uid };
};

export const adminSetUserRoleAction = async (
  userId: string,
  role: "admin" | "user",
) => {
  const session = await getAdminOrThrow();
  if (userId === session.user.id && role !== "admin") {
    return {
      ok: false as const,
      error: "You cannot demote your own administrator account.",
    };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { role },
  });

  await recordPlatformAudit({
    actorId: session.user.id,
    action: "admin.user_role_updated",
    targetType: "user",
    targetId: userId,
    metadata: { role },
  });

  revalidatePath("/admin/users");
  return { ok: true as const };
};

export const adminToggleUserBanAction = async (
  userId: string,
  banned: boolean,
  banReason?: string,
) => {
  const session = await getAdminOrThrow();
  if (userId === session.user.id && banned) {
    return {
      ok: false as const,
      error: "You cannot ban your own administrator account.",
    };
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      banned,
      banReason: banned ? banReason || "Banned by administrator" : null,
      banExpires: null,
    },
  });

  if (banned) {
    await prisma.session.deleteMany({ where: { userId } });
  }

  await recordPlatformAudit({
    actorId: session.user.id,
    action: banned ? "admin.user_banned" : "admin.user_unbanned",
    targetType: "user",
    targetId: userId,
    metadata: { banReason: banReason ?? null },
  });

  revalidatePath("/admin/users");
  return { ok: true as const };
};

export const adminResetUserPasswordAction = async (
  userId: string,
  raw: unknown,
) => {
  const session = await getAdminOrThrow();
  const parsed = adminResetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Password must be at least 8 characters.",
    };
  }

  const passwordHash = await hashPasswordArgon2(parsed.data.newPassword);
  const existingAccount = await prisma.account.findFirst({
    where: { userId, providerId: "credential" },
  });

  if (existingAccount) {
    await prisma.account.update({
      where: { id: existingAccount.id },
      data: { password: passwordHash },
    });
  } else {
    await prisma.account.create({
      data: {
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: passwordHash,
      },
    });
  }

  await prisma.session.deleteMany({ where: { userId } });
  await recordPlatformAudit({
    actorId: session.user.id,
    action: "admin.user_password_reset",
    targetType: "user",
    targetId: userId,
  });

  revalidatePath("/admin/users");
  return { ok: true as const };
};

export const adminDeleteAppAction = async (appId: string, reason?: string) => {
  const session = await getAdminOrThrow();
  const app = await prisma.application.findUnique({
    where: { id: appId },
    select: { id: true, name: true, ownerUid: true },
  });
  if (!app) {
    return { ok: false as const, error: "Application not found." };
  }

  await prisma.application.delete({ where: { id: appId } });
  invalidateAppCache(app.ownerUid);
  await recordPlatformAudit({
    actorId: session.user.id,
    action: "admin.app_moderated_deleted",
    targetType: "application",
    targetId: appId,
    metadata: { name: app.name, ownerUid: app.ownerUid, reason: reason || "Moderation" },
  });

  revalidatePath("/admin/apps");
  revalidatePath("/admin");
  return { ok: true as const };
};

export const updateInstanceSettingsAction = async (raw: unknown) => {
  const session = await getAdminOrThrow();
  const parsed = instanceSettingsSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid instance settings.",
    };
  }

  await prisma.instanceSetting.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      publicRegistrationEnabled: parsed.data.publicRegistrationEnabled,
      defaultLogRetentionDays: parsed.data.defaultLogRetentionDays,
    },
    update: {
      publicRegistrationEnabled: parsed.data.publicRegistrationEnabled,
      defaultLogRetentionDays: parsed.data.defaultLogRetentionDays,
    },
  });

  await recordPlatformAudit({
    actorId: session.user.id,
    action: "admin.instance_settings_updated",
    metadata: parsed.data,
  });

  revalidatePath("/admin/settings");
  revalidatePath("/register");
  return { ok: true as const };
};

export const adminRunCleanupAction = async () => {
  const session = await getAdminOrThrow();
  const setting = await prisma.instanceSetting.findUnique({
    where: { id: "default" },
  });
  const days = setting?.defaultLogRetentionDays ?? 14;
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const now = new Date();

  const [platformLogs, appLogs, nonces, rateBuckets, expiredSessions, deliveries] =
    await Promise.all([
      prisma.platformAuditLog.deleteMany({ where: { createdAt: { lt: cutoff } } }),
      prisma.appAuditLog.deleteMany({ where: { createdAt: { lt: cutoff } } }),
      prisma.apiNonce.deleteMany({ where: { expiresAt: { lt: now } } }),
      prisma.rateLimitBucket.deleteMany({ where: { resetAt: { lt: now } } }),
      prisma.appSession.deleteMany({ where: { expiresAt: { lt: now } } }),
      prisma.webhookDelivery.deleteMany({ where: { createdAt: { lt: cutoff } } }),
    ]);

  await recordPlatformAudit({
    actorId: session.user.id,
    action: "admin.retention_cleanup",
    metadata: {
      days,
      platformLogs: platformLogs.count,
      appLogs: appLogs.count,
      nonces: nonces.count,
      rateBuckets: rateBuckets.count,
      expiredSessions: expiredSessions.count,
      deliveries: deliveries.count,
    },
  });

  revalidatePath("/admin/audit-logs");
  return {
    ok: true as const,
    total:
      platformLogs.count +
      appLogs.count +
      nonces.count +
      rateBuckets.count +
      expiredSessions.count +
      deliveries.count,
  };
};
