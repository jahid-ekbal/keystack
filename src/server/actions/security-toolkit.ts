"use server";

import { revalidatePath } from "next/cache";
import { getAppAccessOrNull } from "@/lib/auth/guards";
import { encryptSecret } from "@/lib/crypto/encryption";
import { generateWebhookSecret } from "@/lib/crypto/secrets";
import prisma from "@/lib/dbClient/prisma";
import { validateWebhookUrl } from "@/lib/security/ssrf";
import { isValidCidrOrIp, isValidIp, normalizeIp } from "@/lib/utils/ip";
import {
  appVariableSchema,
  binaryHashSchema,
  blacklistSchema,
  featureFlagSchema,
  ipWhitelistSchema,
  outboundWebhookSchema,
  proxyWebhookSchema,
} from "@/lib/zodSchema";

export const addBlacklistAction = async (appId: string, raw: unknown) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  const parsed = blacklistSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid blacklist entry.",
    };
  }
  if (parsed.data.type === "ip" && !isValidIp(parsed.data.value)) {
    return { ok: false as const, error: "Enter a valid IP address." };
  }
  const value =
    parsed.data.type === "country" ? parsed.data.value.toUpperCase()
    : parsed.data.type === "ip" ? normalizeIp(parsed.data.value)
    : parsed.data.value;
  try {
    await prisma.blacklistEntry.create({
      data: {
        appId,
        type: parsed.data.type,
        value,
        reason: parsed.data.reason || null,
      },
    });
    revalidatePath(`/apps/${appId}/security`);
    return { ok: true as const };
  } catch {
    return { ok: false as const, error: "Entry already exists." };
  }
};

export const deleteBlacklistAction = async (appId: string, id: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  await prisma.blacklistEntry.deleteMany({ where: { id, appId } });
  revalidatePath(`/apps/${appId}/security`);
  return { ok: true as const };
};

export const addIpWhitelistAction = async (appId: string, raw: unknown) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  const parsed = ipWhitelistSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid IP/CIDR entry." };
  }
  const normalizedCidr = parsed.data.ipCidr.trim();
  if (!isValidCidrOrIp(normalizedCidr)) {
    return { ok: false as const, error: "Enter a valid IP or CIDR range." };
  }
  try {
    await prisma.ipWhitelistEntry.create({
      data: {
        appId,
        ipCidr: normalizedCidr,
        note: parsed.data.note || null,
      },
    });
    revalidatePath(`/apps/${appId}/security`);
    return { ok: true as const };
  } catch {
    return { ok: false as const, error: "IP/CIDR already exists." };
  }
};

export const deleteIpWhitelistAction = async (appId: string, id: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  await prisma.ipWhitelistEntry.deleteMany({ where: { id, appId } });
  revalidatePath(`/apps/${appId}/security`);
  return { ok: true as const };
};

export const addBinaryHashAction = async (appId: string, raw: unknown) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  const parsed = binaryHashSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid SHA-256 hash.",
    };
  }
  try {
    await prisma.binaryHash.create({
      data: {
        appId,
        sha256: parsed.data.sha256.toLowerCase(),
        label: parsed.data.label || null,
        version: parsed.data.version || null,
      },
    });
    revalidatePath(`/apps/${appId}/security`);
    return { ok: true as const };
  } catch {
    return { ok: false as const, error: "Hash already registered." };
  }
};

export const deleteBinaryHashAction = async (appId: string, id: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  await prisma.binaryHash.deleteMany({ where: { id, appId } });
  revalidatePath(`/apps/${appId}/security`);
  return { ok: true as const };
};

export const upsertAppVariableAction = async (appId: string, raw: unknown) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  const parsed = appVariableSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid variable.",
    };
  }
  await prisma.appVariable.upsert({
    where: { appId_key: { appId, key: parsed.data.key } },
    create: {
      appId,
      key: parsed.data.key,
      value: parsed.data.value,
      authenticatedOnly: parsed.data.authenticatedOnly,
    },
    update: {
      value: parsed.data.value,
      authenticatedOnly: parsed.data.authenticatedOnly,
    },
  });
  revalidatePath(`/apps/${appId}/variables`);
  return { ok: true as const };
};

export const deleteAppVariableAction = async (appId: string, id: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  await prisma.appVariable.deleteMany({ where: { id, appId } });
  revalidatePath(`/apps/${appId}/variables`);
  return { ok: true as const };
};

export const upsertFeatureFlagAction = async (appId: string, raw: unknown) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  const parsed = featureFlagSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid feature flag.",
    };
  }

  let payloadObj: unknown = undefined;
  if (parsed.data.payloadJson?.trim()) {
    try {
      payloadObj = JSON.parse(parsed.data.payloadJson);
    } catch {
      return { ok: false as const, error: "Payload must be valid JSON." };
    }
  }

  await prisma.featureFlag.upsert({
    where: { appId_key: { appId, key: parsed.data.key } },
    create: {
      appId,
      key: parsed.data.key,
      enabled: parsed.data.enabled,
      killSwitch: parsed.data.killSwitch,
      description: parsed.data.description || null,
      minVersion: parsed.data.minVersion || null,
      payload: payloadObj ? JSON.parse(JSON.stringify(payloadObj)) : undefined,
    },
    update: {
      enabled: parsed.data.enabled,
      killSwitch: parsed.data.killSwitch,
      description: parsed.data.description || null,
      minVersion: parsed.data.minVersion || null,
      payload: payloadObj ? JSON.parse(JSON.stringify(payloadObj)) : null,
    },
  });
  revalidatePath(`/apps/${appId}/flags`);
  return { ok: true as const };
};

export const toggleFeatureFlagAction = async (
  appId: string,
  flagId: string,
  field: "enabled" | "killSwitch",
  value: boolean,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  await prisma.featureFlag.update({
    where: { id: flagId, appId },
    data: { [field]: value },
  });
  revalidatePath(`/apps/${appId}/flags`);
  return { ok: true as const };
};

export const deleteFeatureFlagAction = async (appId: string, id: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  await prisma.featureFlag.deleteMany({ where: { id, appId } });
  revalidatePath(`/apps/${appId}/flags`);
  return { ok: true as const };
};

export const createProxyWebhookAction = async (appId: string, raw: unknown) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  const parsed = proxyWebhookSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid webhook.",
    };
  }
  const urlCheck = await validateWebhookUrl(parsed.data.url);
  if (!urlCheck.ok) {
    return { ok: false as const, error: urlCheck.error };
  }
  let headersEncrypted: string | null = null;
  if (parsed.data.defaultHeadersJson?.trim()) {
    try {
      JSON.parse(parsed.data.defaultHeadersJson);
      headersEncrypted = encryptSecret(parsed.data.defaultHeadersJson.trim());
    } catch {
      return {
        ok: false as const,
        error: "Default headers must be valid JSON.",
      };
    }
  }
  try {
    await prisma.proxyWebhook.create({
      data: {
        appId,
        name: parsed.data.name,
        urlEncrypted: encryptSecret(parsed.data.url),
        method: parsed.data.method,
        defaultHeadersEncrypted: headersEncrypted,
        authenticatedOnly: parsed.data.authenticatedOnly,
      },
    });
    revalidatePath(`/apps/${appId}/webhooks`);
    return { ok: true as const };
  } catch {
    return { ok: false as const, error: "Proxy webhook name already exists." };
  }
};

export const deleteProxyWebhookAction = async (appId: string, id: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  await prisma.proxyWebhook.deleteMany({ where: { id, appId } });
  revalidatePath(`/apps/${appId}/webhooks`);
  return { ok: true as const };
};

export const createOutboundWebhookAction = async (
  appId: string,
  raw: unknown,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  const parsed = outboundWebhookSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid outbound webhook.",
    };
  }
  const urlCheck = await validateWebhookUrl(parsed.data.url);
  if (!urlCheck.ok) {
    return { ok: false as const, error: urlCheck.error };
  }
  const signingSecret = generateWebhookSecret();
  await prisma.outboundWebhook.create({
    data: {
      appId,
      name: parsed.data.name,
      urlEncrypted: encryptSecret(parsed.data.url),
      signingSecretEncrypted: encryptSecret(signingSecret),
      events: parsed.data.events,
      maxRetries: parsed.data.maxRetries,
      active: parsed.data.active,
    },
  });
  revalidatePath(`/apps/${appId}/webhooks`);
  return { ok: true as const, signingSecret };
};

export const deleteOutboundWebhookAction = async (
  appId: string,
  id: string,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  await prisma.outboundWebhook.deleteMany({ where: { id, appId } });
  revalidatePath(`/apps/${appId}/webhooks`);
  return { ok: true as const };
};

export const toggleOutboundWebhookAction = async (
  appId: string,
  id: string,
  active: boolean,
) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  await prisma.outboundWebhook.updateMany({
    where: { id, appId },
    data: { active },
  });
  revalidatePath(`/apps/${appId}/webhooks`);
  return { ok: true as const };
};

export const cleanupAppLogsAction = async (appId: string) => {
  const access = await getAppAccessOrNull(appId);
  if (!access) return { ok: false as const, error: "Forbidden." };
  const cutoff = new Date(
    Date.now() - access.app.logRetentionDays * 24 * 60 * 60 * 1000,
  );
  const res = await prisma.appAuditLog.deleteMany({
    where: { appId, createdAt: { lt: cutoff } },
  });
  revalidatePath(`/apps/${appId}/logs`);
  return { ok: true as const, deleted: res.count };
};
