import { decryptSecret } from "@/lib/crypto/encryption";
import { verifyEd25519 } from "@/lib/crypto/ed25519";
import { signHmacSha256 } from "@/lib/crypto/hmac";
import { constantTimeEqual, sha256Hex } from "@/lib/crypto/secrets";
import {
  getCachedValue,
  invalidateCachePrefix,
  setCachedValue,
} from "@/lib/cache/lru";
import { checkRateLimit, consumeNonce } from "@/lib/cache/rate-limit";
import { getClientIp } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import { WebhookBlockedError, safeWebhookFetch } from "@/lib/security/ssrf";
import { apiJson } from "@/lib/utils/api-response";
import { ipMatchesEntry, normalizeIp } from "@/lib/utils/ip";
import type { Application } from "@generated/prisma/client";
import type { OutboundWebhookEvent } from "@/lib/types";
import type { NextResponse } from "next/server";

export interface ResolvedAppContext {
  app: Application;
  ed25519PrivateKeyPem: string | null;
  ip: string;
  countryCode: string | null;
  nonce: string | null;
}

export const getCachedApplication = async (
  ownerUid: string,
  name: string,
): Promise<Application | null> => {
  const cacheKey = `app:${ownerUid}:${name}`;
  const cached = getCachedValue<Application>(cacheKey);
  if (cached) return cached;

  const app = await prisma.application.findUnique({
    where: {
      ownerUid_name: {
        ownerUid,
        name,
      },
    },
  });

  if (app) {
    setCachedValue(cacheKey, app, 30_000);
  }
  return app;
};

export const invalidateAppCache = (ownerUid: string, name?: string): void => {
  if (name) {
    invalidateCachePrefix(`app:${ownerUid}:${name}`);
  } else {
    invalidateCachePrefix(`app:${ownerUid}:`);
  }
};

export const extractCountryCode = (req: Request): string | null => {
  const cf = req.headers.get("cf-ipcountry");
  if (cf && cf !== "XX") return cf.toUpperCase();
  const vercel = req.headers.get("x-vercel-ip-country");
  if (vercel) return vercel.toUpperCase();
  return null;
};

export const recordAppAudit = async (params: {
  appId: string;
  endUserId?: string | null;
  event: string;
  ip?: string | null;
  hwid?: string | null;
  metadata?: Record<string, unknown>;
  retentionDays?: number;
}): Promise<void> => {
  try {
    await prisma.appAuditLog.create({
      data: {
        appId: params.appId,
        endUserId: params.endUserId ?? null,
        event: params.event,
        ip: params.ip ?? null,
        hwid: params.hwid ?? null,
        metadata:
          params.metadata ?
            JSON.parse(JSON.stringify(params.metadata))
          : undefined,
      },
    });
    // Opportunistic retention cleanup (~1% of writes) to conserve Neon Free Tier storage
    if (Math.random() < 0.01) {
      const days = params.retentionDays ?? 14;
      const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      void prisma.appAuditLog.deleteMany({
        where: { appId: params.appId, createdAt: { lt: cutoff } },
      });
      void prisma.apiNonce.deleteMany({
        where: { expiresAt: { lt: new Date() } },
      });
    }
  } catch (err) {
    console.error("Failed to record app audit log:", err);
  }
};

export const dispatchOutboundWebhooks = async (params: {
  appId: string;
  event: OutboundWebhookEvent;
  data: Record<string, unknown>;
}): Promise<void> => {
  try {
    const hooks = await prisma.outboundWebhook.findMany({
      where: {
        appId: params.appId,
        active: true,
        events: { has: params.event },
      },
    });
    if (!hooks.length) return;

    const payloadBody = JSON.stringify({
      event: params.event,
      timestamp: new Date().toISOString(),
      appId: params.appId,
      data: params.data,
    });

    await Promise.allSettled(
      hooks.map(async (hook) => {
        const url = decryptSecret(hook.urlEncrypted);
        const signingSecret = decryptSecret(hook.signingSecretEncrypted);
        const signature = signHmacSha256(payloadBody, signingSecret);

        let attempts = 0;
        let success = false;
        let statusCode: number | null = null;
        let errorMsg: string | null = null;
        const maxAttempts = Math.max(1, hook.maxRetries + 1);

        while (attempts < maxAttempts && !success) {
          attempts += 1;
          try {
            const res = await safeWebhookFetch({
              url,
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-KeyStack-Event": params.event,
                "X-KeyStack-Signature": signature,
              },
              body: payloadBody,
              timeoutMs: 5000,
              maxResponseBytes: 4096,
            });
            statusCode = res.statusCode;
            success = res.statusCode >= 200 && res.statusCode < 300;
            if (!success) {
              errorMsg = `HTTP ${res.statusCode}`;
            }
          } catch (err) {
            errorMsg = err instanceof Error ? err.message : "Network error";
            if (err instanceof WebhookBlockedError) {
              break;
            }
          }
        }

        await prisma.webhookDelivery.create({
          data: {
            outboundWebhookId: hook.id,
            event: params.event,
            statusCode,
            attempts,
            success,
            error: success ? null : errorMsg,
          },
        });
      }),
    );
  } catch (err) {
    console.error("Failed to dispatch outbound webhooks:", err);
  }
};

export const checkBlacklistAndWhitelist = async (params: {
  appId: string;
  ip: string;
  hwid?: string | null;
  username?: string | null;
  countryCode?: string | null;
}): Promise<{ blocked: boolean; message?: string }> => {
  const whitelist = await prisma.ipWhitelistEntry.findMany({
    where: { appId: params.appId },
    select: { ipCidr: true },
  });
  if (whitelist.length > 0) {
    const matched = whitelist.some((entry) =>
      ipMatchesEntry(params.ip, entry.ipCidr),
    );
    if (!matched) {
      return { blocked: true, message: "Your IP address is not whitelisted." };
    }
  }

  const orFilters: Array<{
    type: "ip" | "hwid" | "username" | "country";
    value: string;
  }> = [{ type: "ip", value: normalizeIp(params.ip) }];
  if (params.hwid) orFilters.push({ type: "hwid", value: params.hwid });
  if (params.username)
    orFilters.push({ type: "username", value: params.username });
  if (params.countryCode) {
    orFilters.push({ type: "country", value: params.countryCode });
  }

  const hit = await prisma.blacklistEntry.findFirst({
    where: {
      appId: params.appId,
      OR: orFilters,
    },
  });

  if (hit) {
    return {
      blocked: true,
      message: hit.reason || `Access denied: ${hit.type} is blacklisted.`,
    };
  }

  return { blocked: false };
};

export const verifyAppRequest = async (
  req: Request,
  rawBody: string,
  parsed: Record<string, unknown>,
  options?: {
    requireVersion?: boolean;
    requireBinaryHash?: boolean;
    skipPauseCheck?: boolean;
  },
): Promise<
  { ok: true; ctx: ResolvedAppContext } | { ok: false; response: NextResponse }
> => {
  const ip = getClientIp(req);
  const countryCode = extractCountryCode(req);

  const rl = await checkRateLimit({
    key: `v13:ip:${ip}`,
    limit: 120,
    windowSeconds: 60,
    persistent: false,
  });
  if (!rl.allowed) {
    return {
      ok: false,
      response: apiJson(
        { success: false, message: "Too many requests. Please slow down." },
        { status: 429 },
      ),
    };
  }

  const name = typeof parsed.name === "string" ? parsed.name.trim() : "";
  const ownerid =
    typeof parsed.ownerid === "string" ? parsed.ownerid.trim() : "";
  const secret = typeof parsed.secret === "string" ? parsed.secret.trim() : "";
  const ver = typeof parsed.ver === "string" ? parsed.ver.trim() : "";
  const clientHash =
    typeof parsed.hash === "string" ? parsed.hash.trim().toLowerCase() : "";

  if (!name || !ownerid || !secret) {
    return {
      ok: false,
      response: apiJson(
        {
          success: false,
          message: "Missing required credentials: name, ownerid, secret.",
        },
        { status: 400 },
      ),
    };
  }

  const app = await getCachedApplication(ownerid, name);
  if (!app) {
    return {
      ok: false,
      response: apiJson(
        { success: false, message: "Application not found." },
        { status: 404 },
      ),
    };
  }

  const incomingHash = sha256Hex(secret);
  if (!constantTimeEqual(incomingHash, app.secretHash)) {
    await recordAppAudit({
      appId: app.id,
      event: "auth.invalid_secret",
      ip,
      retentionDays: app.logRetentionDays,
    });
    return {
      ok: false,
      response: apiJson(
        { success: false, message: "Invalid application secret." },
        { status: 401 },
      ),
    };
  }

  let ed25519PrivateKeyPem: string | null = null;
  if (app.ed25519Enabled && app.ed25519PrivateKeyEncrypted) {
    try {
      ed25519PrivateKeyPem = decryptSecret(app.ed25519PrivateKeyEncrypted);
    } catch {
      ed25519PrivateKeyPem = null;
    }
  }

  const nonceHeader = req.headers.get("x-nonce")?.trim() || null;

  // Anti-replay verification when Ed25519 is enabled and client includes anti-replay headers
  if (app.ed25519Enabled && app.ed25519PublicKey) {
    const timestampHeader = req.headers.get("x-timestamp")?.trim();
    const signatureHeader = req.headers.get("x-signature")?.trim();
    if (timestampHeader && nonceHeader) {
      const ts = Number(timestampHeader);
      const nowSec = Math.floor(Date.now() / 1000);
      if (Number.isNaN(ts) || Math.abs(nowSec - ts) > app.antiReplayWindowSec) {
        return {
          ok: false,
          response: apiJson(
            {
              success: false,
              message: "Request timestamp outside allowed window.",
            },
            { status: 401, ed25519PrivateKeyPem, nonce: nonceHeader },
          ),
        };
      }
      const nonceAccepted = await consumeNonce({
        appId: app.id,
        nonce: nonceHeader,
        windowSeconds: Math.max(app.antiReplayWindowSec * 2, 120),
      });
      if (!nonceAccepted) {
        return {
          ok: false,
          response: apiJson(
            {
              success: false,
              message: "Duplicate nonce rejected (anti-replay).",
            },
            { status: 409, ed25519PrivateKeyPem, nonce: nonceHeader },
          ),
        };
      }
      if (signatureHeader) {
        const msg = `${timestampHeader}.${nonceHeader}.${rawBody}`;
        const validSig = verifyEd25519(
          msg,
          signatureHeader,
          app.ed25519PublicKey,
        );
        if (!validSig) {
          return {
            ok: false,
            response: apiJson(
              { success: false, message: "Invalid request Ed25519 signature." },
              { status: 401, ed25519PrivateKeyPem, nonce: nonceHeader },
            ),
          };
        }
      }
    }
  }

  if (!options?.skipPauseCheck && app.paused) {
    return {
      ok: false,
      response: apiJson(
        {
          success: false,
          message:
            app.pauseMessage ||
            "This application is currently paused for maintenance.",
        },
        { status: 403, ed25519PrivateKeyPem, nonce: nonceHeader },
      ),
    };
  }

  if (options?.requireVersion && ver && ver !== app.version) {
    return {
      ok: false,
      response: apiJson(
        {
          success: false,
          message: `Outdated client version (${ver}). Latest version is ${app.version}.`,
          code: "invalidver",
          latestVersion: app.version,
          download: app.autoUpdateUrl || null,
        },
        { status: 426, ed25519PrivateKeyPem, nonce: nonceHeader },
      ),
    };
  }

  if (options?.requireBinaryHash && app.binaryHashCheckEnabled) {
    const activeHashes = await prisma.binaryHash.findMany({
      where: { appId: app.id, active: true },
      select: { sha256: true },
    });
    if (activeHashes.length > 0) {
      const matched = activeHashes.some(
        (h) => h.sha256.toLowerCase() === clientHash,
      );
      if (!matched) {
        await recordAppAudit({
          appId: app.id,
          event: "binary.hash_rejected",
          ip,
          hwid: typeof parsed.hwid === "string" ? parsed.hwid : null,
          metadata: { hash: clientHash || "missing" },
          retentionDays: app.logRetentionDays,
        });
        if (app.outboundWebhooksEnabled) {
          void dispatchOutboundWebhooks({
            appId: app.id,
            event: "binary.hash_rejected",
            data: { hash: clientHash || "missing", ip },
          });
        }
        return {
          ok: false,
          response: apiJson(
            {
              success: false,
              message: "Client binary hash verification failed.",
              code: "invalidhash",
            },
            { status: 403, ed25519PrivateKeyPem, nonce: nonceHeader },
          ),
        };
      }
    }
  }

  return {
    ok: true,
    ctx: {
      app,
      ed25519PrivateKeyPem,
      ip,
      countryCode,
      nonce: nonceHeader,
    },
  };
};

export const parseV13Body = async (
  req: Request,
): Promise<{ rawBody: string; parsed: Record<string, unknown> } | null> => {
  try {
    const rawBody = await req.text();
    const parsed = rawBody ? (JSON.parse(rawBody) as unknown) : {};
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return null;
    }
    return { rawBody, parsed: parsed as Record<string, unknown> };
  } catch {
    return null;
  }
};

export const validateAppSession = async (params: {
  appId: string;
  sessionToken: string;
  requireValidatedUser?: boolean;
}) => {
  const tokenHash = sha256Hex(params.sessionToken);
  const session = await prisma.appSession.findUnique({
    where: { tokenHash },
    include: {
      endUser: {
        include: {
          subscriptions: {
            include: { subscription: true },
          },
        },
      },
    },
  });
  if (!session || session.appId !== params.appId) {
    return null;
  }
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.appSession
      .delete({ where: { id: session.id } })
      .catch(() => {});
    return null;
  }
  if (params.requireValidatedUser && (!session.validated || !session.endUser)) {
    return null;
  }
  return session;
};

export const formatEndUserInfo = (endUser: {
  username: string;
  hwid: string | null;
  ip: string | null;
  createdAt: Date;
  lastLoginAt: Date | null;
  subscriptions: Array<{
    expiresAt: Date | null;
    subscription: { name: string; level: number };
  }>;
}) => {
  const now = Date.now();
  const activeSubs = endUser.subscriptions
    .filter((s) => !s.expiresAt || s.expiresAt.getTime() > now)
    .map((s) => ({
      subscription: s.subscription.name,
      level: s.subscription.level,
      expiry: s.expiresAt ? s.expiresAt.toISOString() : "lifetime",
      timeleftSeconds:
        s.expiresAt ?
          Math.max(0, Math.floor((s.expiresAt.getTime() - now) / 1000))
        : -1,
    }));

  return {
    username: endUser.username,
    hwid: endUser.hwid,
    ip: endUser.ip,
    createdate: endUser.createdAt.toISOString(),
    lastlogin: endUser.lastLoginAt?.toISOString() ?? null,
    subscriptions: activeSubs,
  };
};
