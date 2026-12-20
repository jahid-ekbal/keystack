import crypto from "node:crypto";

export interface Ed25519KeyPair {
  publicKeyPem: string;
  privateKeyPem: string;
}

export const generateEd25519KeyPair = (): Ed25519KeyPair => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519", {
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
  return {
    publicKeyPem: publicKey,
    privateKeyPem: privateKey,
  };
};

export const signEd25519 = (
  message: string | Buffer,
  privateKeyPem: string,
): string => {
  const data = typeof message === "string" ? Buffer.from(message, "utf8") : message;
  const signature = crypto.sign(null, data, privateKeyPem);
  return signature.toString("base64");
};

export const verifyEd25519 = (
  message: string | Buffer,
  signatureBase64: string,
  publicKeyPem: string,
): boolean => {
  try {
    const data =
      typeof message === "string" ? Buffer.from(message, "utf8") : message;
    const signature = Buffer.from(signatureBase64, "base64");
    return crypto.verify(null, data, publicKeyPem, signature);
  } catch {
    return false;
  }
};
