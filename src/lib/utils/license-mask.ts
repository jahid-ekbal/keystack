import crypto from "node:crypto";

export type LicenseCharset = "alnum" | "alpha" | "numeric" | "hex";
export type LicenseCasing = "upper" | "lower" | "mixed";

const CHARSETS: Record<LicenseCharset, string> = {
  alnum: "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
  alpha: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  numeric: "0123456789",
  hex: "0123456789ABCDEF",
};

const applyCasing = (chars: string, casing: LicenseCasing): string => {
  if (casing === "lower") return chars.toLowerCase();
  if (casing === "mixed") {
    return `${chars.toUpperCase()}${chars.toLowerCase().replace(/[lo]/g, "")}`;
  }
  return chars.toUpperCase();
};

export const generateLicenseKey = (
  mask: string,
  charset: LicenseCharset = "alnum",
  casing: LicenseCasing = "upper",
): string => {
  const pool =
    charset === "numeric" ? CHARSETS.numeric : applyCasing(CHARSETS[charset], casing);
  const poolLength = pool.length;
  let result = "";
  for (const ch of mask) {
    if (ch === "*") {
      result += pool[crypto.randomInt(0, poolLength)];
    } else if (ch === "#") {
      result += CHARSETS.numeric[crypto.randomInt(0, 10)];
    } else if (ch === "@") {
      const alphaPool = applyCasing(CHARSETS.alpha, casing);
      result += alphaPool[crypto.randomInt(0, alphaPool.length)];
    } else {
      result += ch;
    }
  }
  return result;
};

export const generateBulkLicenseKeys = (params: {
  count: number;
  mask: string;
  charset: LicenseCharset;
  casing: LicenseCasing;
}): string[] => {
  const keys = new Set<string>();
  const maxAttempts = params.count * 10;
  let attempts = 0;
  while (keys.size < params.count && attempts < maxAttempts) {
    keys.add(generateLicenseKey(params.mask, params.charset, params.casing));
    attempts += 1;
  }
  return Array.from(keys);
};
