"use server";

import { revalidatePath } from "next/cache";
import { invalidateAppCache } from "@/lib/api/v13-pipeline";
import {
  getAppAccessOrNull,
  recordPlatformAudit,
  requireSession,
} from "@/lib/auth/guards";
import { encryptSecret } from "@/lib/crypto/encryption";
import { generateEd25519KeyPair } from "@/lib/crypto/ed25519";
import {
  generateAppSecret,
  getSecretPrefix,
  sha256Hex,
  slugifyAppName,
} from "@/lib/crypto/secrets";
import prisma from "@/lib/dbClient/prisma";
import { createAppSchema, updateAppSettingsSchema } from "@/lib/zodSchema";

export const createApplicationAction = async (raw: unknown) => {
  const session = await requireSession();
  const parsed = createAppSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid application settings.",
    };
  }

  const data = parsed.data;
  const ownerUid = (session.user as { uid?: string }).uid;
  if (!ownerUid) {
    return { ok: false as const, error: "Owner UID is missing." };
  }

  const existing = await prisma.application.findUnique({
    where: { ownerUid_name: { ownerUid, name: data.name } },
    select: { id: true },
  });
  if (existing) {
    return {
      ok: false as const,
      error: "You already have an application with this name.",
    };
  }

  const plainSecret = generateAppSecret();
  const needsEd25519 = data.ed25519Enabled || data.offlineLicEnabled;
  const keyPair = needsEd25519 ? generateEd25519KeyPair() : null;

  const baseSlug = slugifyAppName(data.name);
  const slugExists = await prisma.application.findUnique({
    where: { ownerUid_slug: { ownerUid, slug: baseSlug } },
    select: { id: true },
  });
  const finalSlug = slugExists
    ? `${baseSlug}-${Date.now().toString(36)}`
    : baseSlug;

  const app = await prisma.application.create({
    data: {
      ownerId: session.user.id,
      ownerUid,
      name: data.name,
      slug: finalSlug,
      secretEncrypted: encryptSecret(plainSecret),
      secretHash: sha256Hex(plainSecret),
      secretPrefix: getSecretPrefix(plainSecret),
      version: data.version,
      hwidLockEnabled: data.hwidLockEnabled,
      hwidResetCooldownHours: data.hwidResetCooldownHours,
      maxSeatsDefault: data.maxSeatsDefault,
      sessionDurationMinutes: data.sessionDurationMinutes,
      logRetentionDays: data.logRetentionDays,
      ed25519Enabled: needsEd25519,
      ed25519PublicKey: keyPair?.publicKeyPem ?? null,
      ed25519PrivateKeyEncrypted: keyPair
        ? encryptSecret(keyPair.privateKeyPem)
        : null,
      antiReplayWindowSec: data.antiReplayWindowSec,
      offlineLicEnabled: data.offlineLicEnabled,
      offlineGraceHours: data.offlineGraceHours,
      multiDeviceEnabled: data.multiDeviceEnabled,
      binaryHashCheckEnabled: data.binaryHashCheckEnabled,
      featureFlagsEnabled: data.featureFlagsEnabled,
      outboundWebhooksEnabled: data.outboundWebhooksEnabled,
      subscriptions: {
        create: {
          name: "Default",
          level: 1,
          description: "Default subscription tier",
        },
      },
    },
  });

  await recordPlatformAudit({
    actorId: session.user.id,
    action: "app.created",
    targetType: "application",
    targetId: app.id,
    metadata: { name: app.name },
  });

  revalidatePath("/apps");
  revalidatePath("/dashboard");
  return {
    ok: true as const,
    appId: app.id,
    credentials: {
      name: app.name,
      ownerId: app.ownerUid,
      secret: plainSecret,
      publicKey: keyPair?.publicKeyPem ?? null,
    },
  };
};

export const updateApplicationSettingsAction = async (
  appId: string,
  raw: unknown,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) {
    return { ok: false as const, error: "Forbidden." };
  }

  const parsed = updateAppSettingsSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid settings.",
    };
  }

  const data = parsed.data;
  const needsEd25519 = data.ed25519Enabled || data.offlineLicEnabled;
  let ed25519PublicKey = access.app.ed25519PublicKey;
  let ed25519PrivateKeyEncrypted = access.app.ed25519PrivateKeyEncrypted;

  if (needsEd25519 && (!ed25519PublicKey || !ed25519PrivateKeyEncrypted)) {
    const keyPair = generateEd25519KeyPair();
    ed25519PublicKey = keyPair.publicKeyPem;
    ed25519PrivateKeyEncrypted = encryptSecret(keyPair.privateKeyPem);
  }

  const updated = await prisma.application.update({
    where: { id: appId },
    data: {
      name: data.name,
      version: data.version,
      paused: data.paused,
      pauseMessage: data.pauseMessage || null,
      autoUpdateUrl: data.autoUpdateUrl || null,
      hwidLockEnabled: data.hwidLockEnabled,
      hwidResetCooldownHours: data.hwidResetCooldownHours,
      maxSeatsDefault: data.maxSeatsDefault,
      sessionDurationMinutes: data.sessionDurationMinutes,
      logRetentionDays: data.logRetentionDays,
      ed25519Enabled: needsEd25519,
      ed25519PublicKey,
      ed25519PrivateKeyEncrypted,
      antiReplayWindowSec: data.antiReplayWindowSec,
      offlineLicEnabled: data.offlineLicEnabled,
      offlineGraceHours: data.offlineGraceHours,
      multiDeviceEnabled: data.multiDeviceEnabled,
      binaryHashCheckEnabled: data.binaryHashCheckEnabled,
      featureFlagsEnabled: data.featureFlagsEnabled,
      outboundWebhooksEnabled: data.outboundWebhooksEnabled,
    },
  });

  invalidateAppCache(access.app.ownerUid);
  revalidatePath(`/apps/${appId}`);
  revalidatePath(`/apps/${appId}/settings`);
  return { ok: true as const, app: updated };
};

export const rotateAppSecretAction = async (appId: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) {
    return { ok: false as const, error: "Forbidden." };
  }

  const newSecret = generateAppSecret();
  await prisma.application.update({
    where: { id: appId },
    data: {
      secretEncrypted: encryptSecret(newSecret),
      secretHash: sha256Hex(newSecret),
      secretPrefix: getSecretPrefix(newSecret),
    },
  });

  invalidateAppCache(access.app.ownerUid);
  await recordPlatformAudit({
    actorId: access.session.user.id,
    action: "app.secret_rotated",
    targetType: "application",
    targetId: appId,
  });

  revalidatePath(`/apps/${appId}`);
  revalidatePath(`/apps/${appId}/settings`);
  return { ok: true as const, secret: newSecret };
};

export const regenerateEd25519Action = async (appId: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) {
    return { ok: false as const, error: "Forbidden." };
  }

  const keyPair = generateEd25519KeyPair();
  await prisma.application.update({
    where: { id: appId },
    data: {
      ed25519Enabled: true,
      ed25519PublicKey: keyPair.publicKeyPem,
      ed25519PrivateKeyEncrypted: encryptSecret(keyPair.privateKeyPem),
    },
  });

  invalidateAppCache(access.app.ownerUid);
  revalidatePath(`/apps/${appId}/security`);
  return { ok: true as const, publicKey: keyPair.publicKeyPem };
};

export const toggleAppPauseAction = async (appId: string, paused: boolean) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) {
    return { ok: false as const, error: "Forbidden." };
  }
  await prisma.application.update({
    where: { id: appId },
    data: { paused },
  });
  invalidateAppCache(access.app.ownerUid);
  revalidatePath(`/apps/${appId}`);
  revalidatePath("/apps");
  return { ok: true as const };
};

export const deleteApplicationAction = async (appId: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) {
    return { ok: false as const, error: "Forbidden." };
  }

  await prisma.application.delete({ where: { id: appId } });
  invalidateAppCache(access.app.ownerUid);
  await recordPlatformAudit({
    actorId: access.session.user.id,
    action: "app.deleted",
    targetType: "application",
    targetId: appId,
    metadata: { name: access.app.name, ownerUid: access.app.ownerUid },
  });

  revalidatePath("/apps");
  revalidatePath("/dashboard");
  revalidatePath("/admin/apps");
  return { ok: true as const };
};
