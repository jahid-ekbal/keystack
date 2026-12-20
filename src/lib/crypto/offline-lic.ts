import { signEd25519, verifyEd25519 } from "./ed25519";

export interface OfflineLicensePayload {
  format: "keystack-lic-v1";
  appName: string;
  ownerUid: string;
  licenseKey: string;
  subscription: string;
  subscriptionLevel: number;
  hwid: string | null;
  maxSeats: number;
  issuedAt: string;
  expiresAt: string | null;
  offlineGraceHours: number;
  offlineValidUntil: string;
}

export interface SignedOfflineLicense {
  payload: OfflineLicensePayload;
  signature: string;
  algorithm: "Ed25519";
}

export const createSignedOfflineLicense = (
  payload: OfflineLicensePayload,
  privateKeyPem: string,
): SignedOfflineLicense => {
  const canonical = JSON.stringify(payload);
  const signature = signEd25519(canonical, privateKeyPem);
  return {
    payload,
    signature,
    algorithm: "Ed25519",
  };
};

export const verifySignedOfflineLicense = (
  lic: SignedOfflineLicense,
  publicKeyPem: string,
): boolean => {
  const canonical = JSON.stringify(lic.payload);
  return verifyEd25519(canonical, lic.signature, publicKeyPem);
};
