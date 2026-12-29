"use server";

import { revalidatePath } from "next/cache";
import { hashPasswordArgon2 } from "@/lib/auth/argon2";
import { getAppAccessOrNull } from "@/lib/auth/guards";
import { decryptSecret } from "@/lib/crypto/encryption";
import { createSignedOfflineLicense } from "@/lib/crypto/offline-lic";
import prisma from "@/lib/dbClient/prisma";
import { extendDate, type DurationUnitType } from "@/lib/utils/duration";
import { generateBulkLicenseKeys } from "@/lib/utils/license-mask";
import {
  createEndUserSchema,
  createSubscriptionSchema,
  generateLicensesSchema,
} from "@/lib/zodSchema";
import { addHours } from "date-fns";

export const createSubscriptionAction = async (appId: string, raw: unknown) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };

  const parsed = createSubscriptionSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid subscription.",
    };
  }

  try {
    await prisma.subscription.create({
      data: {
        appId,
        name: parsed.data.name,
        level: parsed.data.level,
        description: parsed.data.description || null,
      },
    });
    revalidatePath(`/apps/${appId}/subscriptions`);
    revalidatePath(`/apps/${appId}/licenses`);
    return { ok: true as const };
  } catch {
    return { ok: false as const, error: "Subscription name already exists." };
  }
};

export const deleteSubscriptionAction = async (
  appId: string,
  subscriptionId: string,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };

  try {
    await prisma.subscription.delete({
      where: { id: subscriptionId, appId },
    });
    revalidatePath(`/apps/${appId}/subscriptions`);
    return { ok: true as const };
  } catch {
    return {
      ok: false as const,
      error: "Cannot delete a subscription tier that still has licenses.",
    };
  }
};

export const generateLicensesAction = async (appId: string, raw: unknown) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };

  const parsed = generateLicensesSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid license parameters.",
    };
  }

  const data = parsed.data;
  const sub = await prisma.subscription.findFirst({
    where: { id: data.subscriptionId, appId },
    select: { id: true },
  });
  if (!sub) {
    return { ok: false as const, error: "Subscription tier not found." };
  }

  const keys = generateBulkLicenseKeys({
    count: data.count,
    mask: data.mask,
    charset: data.charset,
    casing: data.casing,
  });

  if (keys.length === 0) {
    return {
      ok: false as const,
      error: "Could not generate unique keys with the given mask.",
    };
  }

  await prisma.license.createMany({
    data: keys.map((key) => ({
      appId,
      subscriptionId: sub.id,
      key,
      mask: data.mask,
      durationValue: data.durationValue,
      durationUnit: data.durationUnit,
      maxSeats: access.app.multiDeviceEnabled ? data.maxSeats : 1,
      status: "unused",
      note: data.note || null,
      isTrial: data.isTrial,
    })),
    skipDuplicates: true,
  });

  revalidatePath(`/apps/${appId}/licenses`);
  revalidatePath(`/apps/${appId}`);
  return { ok: true as const, keys };
};

export const updateLicenseStatusAction = async (
  appId: string,
  licenseId: string,
  status: "unused" | "used" | "expired" | "banned" | "paused",
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };

  const license = await prisma.license.findFirst({
    where: { id: licenseId, appId },
    select: { usedByEndUserId: true, expiresAt: true },
  });
  if (!license) return { ok: false as const, error: "License not found." };

  // Resuming a paused license must not release a key that is already bound.
  if (status === "unused" && license.usedByEndUserId) {
    status =
      license.expiresAt && license.expiresAt.getTime() <= Date.now() ?
        "expired"
      : "used";
  }

  await prisma.license.update({
    where: { id: licenseId, appId },
    data: { status },
  });
  revalidatePath(`/apps/${appId}/licenses`);
  return { ok: true as const };
};

export const deleteLicenseAction = async (appId: string, licenseId: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };

  await prisma.license.delete({ where: { id: licenseId, appId } });
  revalidatePath(`/apps/${appId}/licenses`);
  return { ok: true as const };
};

export const purgeUnusedLicensesAction = async (appId: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };

  const res = await prisma.license.deleteMany({
    where: { appId, status: "unused", usedByEndUserId: null },
  });
  revalidatePath(`/apps/${appId}/licenses`);
  return { ok: true as const, deleted: res.count };
};

export const extendActiveSubscriptionsAction = async (
  appId: string,
  value: number,
  unit: DurationUnitType,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  if (value <= 0 || value > 3650) {
    return { ok: false as const, error: "Duration value out of range." };
  }

  const subs = await prisma.endUserSubscription.findMany({
    where: {
      endUser: { appId },
      expiresAt: { not: null },
    },
  });

  await Promise.all(
    subs.map((s) =>
      prisma.endUserSubscription.update({
        where: { id: s.id },
        data: { expiresAt: extendDate(s.expiresAt, value, unit) },
      }),
    ),
  );

  revalidatePath(`/apps/${appId}/users`);
  return { ok: true as const, updated: subs.length };
};

export const exportOfflineLicenseAction = async (
  appId: string,
  licenseId: string,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  if (!access.app.offlineLicEnabled || !access.app.ed25519PrivateKeyEncrypted) {
    return {
      ok: false as const,
      error: "Enable Offline Licensing (.lic) in App Settings first.",
    };
  }
  const license = await prisma.license.findFirst({
    where: { id: licenseId, appId },
    include: { subscription: true, usedByEndUser: true },
  });
  if (!license) return { ok: false as const, error: "License not found." };

  const privateKeyPem = decryptSecret(access.app.ed25519PrivateKeyEncrypted);
  const now = new Date();
  const signed = createSignedOfflineLicense(
    {
      format: "keystack-lic-v1",
      appName: access.app.name,
      ownerUid: access.app.ownerUid,
      licenseKey: license.key,
      subscription: license.subscription.name,
      subscriptionLevel: license.subscription.level,
      hwid: license.usedByEndUser?.hwid ?? null,
      maxSeats: license.maxSeats,
      issuedAt: now.toISOString(),
      expiresAt: license.expiresAt?.toISOString() ?? null,
      offlineGraceHours: access.app.offlineGraceHours,
      offlineValidUntil: addHours(
        now,
        access.app.offlineGraceHours,
      ).toISOString(),
    },
    privateKeyPem,
  );
  return {
    ok: true as const,
    filename: `${access.app.slug}-${license.key.slice(0, 8)}.lic`,
    content: JSON.stringify(signed, null, 2),
  };
};

export const createEndUserAction = async (appId: string, raw: unknown) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };

  const parsed = createEndUserSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid end-user input.",
    };
  }

  const passwordHash = await hashPasswordArgon2(parsed.data.password);
  const expiresAt = extendDate(
    null,
    parsed.data.durationValue,
    parsed.data.durationUnit,
  );

  try {
    await prisma.endUser.create({
      data: {
        appId,
        username: parsed.data.username,
        passwordHash,
        subscriptions: {
          create: {
            subscriptionId: parsed.data.subscriptionId,
            expiresAt,
          },
        },
      },
    });
    revalidatePath(`/apps/${appId}/users`);
    return { ok: true as const };
  } catch {
    return {
      ok: false as const,
      error: "Username already exists in this app.",
    };
  }
};

export const toggleEndUserBanAction = async (
  appId: string,
  endUserId: string,
  banned: boolean,
  banReason?: string,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };

  await prisma.endUser.update({
    where: { id: endUserId, appId },
    data: { banned, banReason: banned ? banReason || "Banned by owner" : null },
  });
  if (banned) {
    await prisma.appSession.deleteMany({ where: { appId, endUserId } });
  }
  revalidatePath(`/apps/${appId}/users`);
  revalidatePath(`/apps/${appId}/sessions`);
  return { ok: true as const };
};

export const toggleEndUserPauseAction = async (
  appId: string,
  endUserId: string,
  paused: boolean,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };

  await prisma.endUser.update({
    where: { id: endUserId, appId },
    data: { paused },
  });
  revalidatePath(`/apps/${appId}/users`);
  return { ok: true as const };
};

export const resetEndUserHwidAction = async (
  appId: string,
  endUserId: string,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };

  await prisma.$transaction([
    prisma.endUser.update({
      where: { id: endUserId, appId },
      data: { hwid: null, hwidResetAt: new Date() },
    }),
    prisma.endUserDevice.deleteMany({ where: { appId, endUserId } }),
  ]);
  revalidatePath(`/apps/${appId}/users`);
  return { ok: true as const };
};

export const resetEndUserPasswordAction = async (
  appId: string,
  endUserId: string,
  newPassword: string,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  if (newPassword.length < 6) {
    return {
      ok: false as const,
      error: "Password must be at least 6 characters.",
    };
  }
  const passwordHash = await hashPasswordArgon2(newPassword);
  await prisma.endUser.update({
    where: { id: endUserId, appId },
    data: { passwordHash },
  });
  revalidatePath(`/apps/${appId}/users`);
  return { ok: true as const };
};

export const deleteEndUserAction = async (appId: string, endUserId: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  await prisma.endUser.delete({ where: { id: endUserId, appId } });
  revalidatePath(`/apps/${appId}/users`);
  return { ok: true as const };
};

export const revokeAppSessionAction = async (
  appId: string,
  sessionId: string,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  await prisma.appSession.deleteMany({ where: { id: sessionId, appId } });
  revalidatePath(`/apps/${appId}/sessions`);
  return { ok: true as const };
};

export const revokeAllAppSessionsAction = async (appId: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  const res = await prisma.appSession.deleteMany({ where: { appId } });
  revalidatePath(`/apps/${appId}/sessions`);
  return { ok: true as const, deleted: res.count };
};
