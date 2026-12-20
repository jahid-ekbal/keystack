import prisma from "@/lib/dbClient/prisma";
import { nonceLru, rateLimitLru } from "./lru";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

export const checkRateLimit = async (params: {
  key: string;
  limit: number;
  windowSeconds: number;
  persistent?: boolean;
}): Promise<RateLimitResult> => {
  const now = Date.now();
  const windowMs = params.windowSeconds * 1000;
  const cached = rateLimitLru.get(params.key);

  if (cached && cached.resetAt > now) {
    cached.count += 1;
    rateLimitLru.set(params.key, cached, { ttl: cached.resetAt - now });
    return {
      allowed: cached.count <= params.limit,
      remaining: Math.max(0, params.limit - cached.count),
      resetAt: new Date(cached.resetAt),
    };
  }

  const resetAtMs = now + windowMs;
  rateLimitLru.set(
    params.key,
    { count: 1, resetAt: resetAtMs },
    { ttl: windowMs },
  );

  if (!params.persistent) {
    return {
      allowed: true,
      remaining: Math.max(0, params.limit - 1),
      resetAt: new Date(resetAtMs),
    };
  }

  try {
    const resetAt = new Date(resetAtMs);
    const existing = await prisma.rateLimitBucket.findUnique({
      where: { key: params.key },
    });
    if (!existing || existing.resetAt.getTime() <= now) {
      await prisma.rateLimitBucket.upsert({
        where: { key: params.key },
        create: { key: params.key, count: 1, resetAt },
        update: { count: 1, resetAt },
      });
      return {
        allowed: true,
        remaining: Math.max(0, params.limit - 1),
        resetAt,
      };
    }
    const updated = await prisma.rateLimitBucket.update({
      where: { key: params.key },
      data: { count: { increment: 1 } },
    });
    rateLimitLru.set(
      params.key,
      { count: updated.count, resetAt: updated.resetAt.getTime() },
      { ttl: Math.max(1000, updated.resetAt.getTime() - now) },
    );
    return {
      allowed: updated.count <= params.limit,
      remaining: Math.max(0, params.limit - updated.count),
      resetAt: updated.resetAt,
    };
  } catch {
    return {
      allowed: true,
      remaining: Math.max(0, params.limit - 1),
      resetAt: new Date(resetAtMs),
    };
  }
};

export const consumeNonce = async (params: {
  appId: string;
  nonce: string;
  windowSeconds: number;
}): Promise<boolean> => {
  const cacheKey = `${params.appId}:${params.nonce}`;
  if (nonceLru.has(cacheKey)) {
    return false;
  }
  const expiresAt = new Date(Date.now() + params.windowSeconds * 1000);
  try {
    await prisma.apiNonce.create({
      data: {
        appId: params.appId,
        nonce: params.nonce,
        expiresAt,
      },
    });
    nonceLru.set(cacheKey, true, { ttl: params.windowSeconds * 1000 });
    return true;
  } catch {
    return false;
  }
};
