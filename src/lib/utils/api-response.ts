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
