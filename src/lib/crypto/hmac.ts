import crypto from "node:crypto";

export const signHmacSha256 = (payload: string, secret: string): string => {
  return crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex");
};

export const verifyHmacSha256 = (
  payload: string,
  secret: string,
  signatureHex: string,
): boolean => {
  const expected = signHmacSha256(payload, secret);
  const bufA = Buffer.from(expected, "hex");
  const bufB = Buffer.from(signatureHex, "hex");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
};
