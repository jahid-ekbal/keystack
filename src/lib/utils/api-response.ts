import { NextResponse } from "next/server";
import { signEd25519 } from "@/lib/crypto/ed25519";

export const apiJson = (
  data: Record<string, unknown>,
  options?: {
    status?: number;
    ed25519PrivateKeyPem?: string | null;
    nonce?: string | null;
    headers?: Record<string, string>;
  },
): NextResponse => {
  const status = options?.status ?? 200;
  const body = JSON.stringify(data);
  const headers = new Headers(options?.headers);
  headers.set("Content-Type", "application/json; charset=utf-8");

  if (options?.ed25519PrivateKeyPem) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = options.nonce ?? "";
    const message = `${timestamp}.${nonce}.${body}`;
    const signature = signEd25519(message, options.ed25519PrivateKeyPem);
    headers.set("X-Signature", signature);
    headers.set("X-Timestamp", timestamp);
    if (nonce) {
      headers.set("X-Nonce", nonce);
    }
    headers.set("X-Signature-Alg", "Ed25519");
  }

  return new NextResponse(body, { status, headers });
};

export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  const value = bytes / Math.pow(1024, idx);
  return `${value.toFixed(value >= 10 || idx === 0 ? 0 : 1)} ${units[idx]}`;
};

export const isValidCidrOrIp = (input: string): boolean => {
  const trimmed = input.trim();
  const ipv4Cidr =
    /^(?:\d{1,3}\.){3}\d{1,3}(?:\/(?:[0-9]|[12][0-9]|3[0-2]))?$/;
  if (ipv4Cidr.test(trimmed)) {
    const ipPart = trimmed.split("/")[0];
    return ipPart.split(".").every((octet) => Number(octet) <= 255);
  }
  return /^[0-9a-fA-F:]+(?:\/(?:1[01][0-9]|12[0-8]|[1-9]?[0-9]))?$/.test(
    trimmed,
  );
};

export const ipMatchesEntry = (ip: string, entry: string): boolean => {
  const cleanIp = ip.trim();
  const cleanEntry = entry.trim();
  if (!cleanEntry.includes("/")) {
    return cleanIp === cleanEntry;
  }
  const [network, prefixStr] = cleanEntry.split("/");
  const prefix = Number(prefixStr);
  if (Number.isNaN(prefix)) return false;

  const toIpv4Int = (addr: string): number | null => {
    const parts = addr.split(".");
    if (parts.length !== 4) return null;
    let num = 0;
    for (const part of parts) {
      const oct = Number(part);
      if (Number.isNaN(oct) || oct < 0 || oct > 255) return null;
      num = (num << 8) + oct;
    }
    return num >>> 0;
  };

  const ipInt = toIpv4Int(cleanIp);
  const netInt = toIpv4Int(network);
  if (ipInt === null || netInt === null || prefix < 0 || prefix > 32) {
    return false;
  }
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  return (ipInt & mask) === (netInt & mask);
};
