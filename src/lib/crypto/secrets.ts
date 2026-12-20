import crypto from "node:crypto";

export const generateAppSecret = (): string => {
  return crypto.randomBytes(32).toString("hex");
};

export const generateSessionToken = (): string => {
  return crypto.randomBytes(32).toString("base64url");
};

export const generateWebhookSecret = (): string => {
  return `whsec_${crypto.randomBytes(24).toString("base64url")}`;
};

export const sha256Hex = (value: string | Buffer): string => {
  return crypto.createHash("sha256").update(value).digest("hex");
};

export const constantTimeEqual = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
};

export const getSecretPrefix = (secret: string): string => {
  return secret.slice(0, 8);
};

export const slugifyAppName = (name: string): string => {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `app-${crypto.randomBytes(3).toString("hex")}`;
};
