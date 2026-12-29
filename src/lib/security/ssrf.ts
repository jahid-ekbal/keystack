import dns from "node:dns/promises";
import http, { type IncomingHttpHeaders } from "node:http";
import https from "node:https";
import net from "node:net";
import { serverEnv } from "@/lib/env/serverEnv";
import { parseIp } from "@/lib/utils/ip";

export type WebhookBlockedCode =
  | "invalid_url"
  | "invalid_protocol"
  | "dns_failed"
  | "blocked_address"
  | "too_many_redirects"
  | "timeout"
  | "network_error";

export class WebhookBlockedError extends Error {
  readonly code: WebhookBlockedCode;

  constructor(code: WebhookBlockedCode, message: string) {
    super(message);
    this.name = "WebhookBlockedError";
    this.code = code;
  }
}

interface ResolvedAddress {
  address: string;
  family: 4 | 6;
}

export interface WebhookTarget {
  url: URL;
  hostname: string;
  port: number;
  addresses: ResolvedAddress[];
}

export interface SafeWebhookRequest {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string | Buffer;
  timeoutMs?: number;
  maxRedirects?: number;
  maxResponseBytes?: number;
}

export interface SafeWebhookResponse {
  statusCode: number;
  headers: IncomingHttpHeaders;
  body: string;
  url: string;
}

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const DEFAULT_TIMEOUT_MS = 5_000;
const DEFAULT_MAX_REDIRECTS = 3;
const DEFAULT_MAX_RESPONSE_BYTES = 64 * 1024;

const allowPrivateWebhooks = (): boolean =>
  serverEnv.KEYSTACK_ALLOW_PRIVATE_WEBHOOKS === "1";

const isPrivateIpv4 = (bytes: Uint8Array): boolean => {
  const [a, b, c] = bytes;
  if (a === 0) return true; // 0.0.0.0/8 "this network"
  if (a === 10) return true; // 10.0.0.0/8 private
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local + cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // 192.0.0.0/24 and TEST-NET-1
  if (a === 192 && b === 88 && c === 99) return true; // 192.88.99.0/24 6to4 relay anycast
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast (224.0.0.0/4) and reserved/broadcast (240.0.0.0/4)
  return false;
};

const isPrivateIpv6 = (bytes: Uint8Array): boolean => {
  const groups: number[] = [];
  for (let index = 0; index < 8; index += 1) {
    groups.push((bytes[index * 2] << 8) | bytes[index * 2 + 1]);
  }
  const allZeroPrefix = groups.slice(0, 5).every((group) => group === 0);

  if (groups.every((group) => group === 0)) return true; // :: unspecified
  if (allZeroPrefix && groups[5] === 0 && groups[6] === 0 && groups[7] === 1) {
    return true; // ::1 loopback
  }
  if ((groups[0] & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((groups[0] & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((groups[0] & 0xffc0) === 0xfec0) return true; // fec0::/10 deprecated site-local
  if ((groups[0] & 0xff00) === 0xff00) return true; // ff00::/8 multicast
  if (groups[0] === 0x2001 && groups[1] === 0x0db8) return true; // 2001:db8::/32 documentation
  if (
    groups[0] === 0x0100 &&
    groups[1] === 0 &&
    groups[2] === 0 &&
    groups[3] === 0
  ) {
    return true; // 100::/64 discard-only
  }
  if (groups[0] === 0x2001 && (groups[1] & 0xfe00) === 0) return true; // 2001::/23 IETF special use (incl. Teredo)
  if (groups[0] === 0x2002) return true; // 6to4 tunnels can embed private IPv4
  if (
    groups[0] === 0x0064 &&
    groups[1] === 0xff9b &&
    groups[2] === 0 &&
    groups[3] === 0
  ) {
    const embedded = new Uint8Array(4);
    embedded[0] = (groups[6] >> 8) & 0xff;
    embedded[1] = groups[6] & 0xff;
    embedded[2] = (groups[7] >> 8) & 0xff;
    embedded[3] = groups[7] & 0xff;
    return isPrivateIpv4(embedded); // 64:ff9b::/96 NAT64
  }
  if (allZeroPrefix && groups[5] === 0) {
    const embedded = new Uint8Array(4);
    embedded[0] = (groups[6] >> 8) & 0xff;
    embedded[1] = groups[6] & 0xff;
    embedded[2] = (groups[7] >> 8) & 0xff;
    embedded[3] = groups[7] & 0xff;
    return isPrivateIpv4(embedded); // IPv4-compatible ::/96
  }
  return false;
};

export const isPrivateOrReservedIp = (address: string): boolean => {
  const parsed = parseIp(address);
  if (!parsed) return true;
  return parsed.family === 4 ?
      isPrivateIpv4(parsed.bytes)
    : isPrivateIpv6(parsed.bytes);
};

const parseWebhookUrl = (rawUrl: string): URL => {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new WebhookBlockedError("invalid_url", "Webhook URL is not valid.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new WebhookBlockedError(
      "invalid_protocol",
      "Webhook URL must use http:// or https://.",
    );
  }
  if (url.username || url.password) {
    throw new WebhookBlockedError(
      "invalid_url",
      "Webhook URL must not include embedded credentials.",
    );
  }
  return url;
};

const unbracketHostname = (hostname: string): string =>
  hostname.replace(/^\[/, "").replace(/\]$/, "");

export const resolveWebhookTarget = async (
  rawUrl: string,
): Promise<WebhookTarget> => {
  const url = parseWebhookUrl(rawUrl);
  const hostname = unbracketHostname(url.hostname).toLowerCase();
  if (!hostname) {
    throw new WebhookBlockedError(
      "invalid_url",
      "Webhook URL is missing a host.",
    );
  }
  const port =
    url.port ? Number(url.port)
    : url.protocol === "https:" ? 443
    : 80;

  const literalFamily = net.isIP(hostname);
  let addresses: ResolvedAddress[];
  if (literalFamily === 4 || literalFamily === 6) {
    addresses = [{ address: hostname, family: literalFamily }];
  } else {
    let resolved: Array<{ address: string; family: number }>;
    try {
      resolved = await dns.lookup(hostname, { all: true, verbatim: true });
    } catch {
      throw new WebhookBlockedError(
        "dns_failed",
        `Could not resolve webhook host "${hostname}".`,
      );
    }
    addresses = resolved.map((entry) => ({
      address: entry.address,
      family: entry.family === 6 ? 6 : 4,
    }));
  }

  if (addresses.length === 0) {
    throw new WebhookBlockedError(
      "dns_failed",
      `Could not resolve webhook host "${hostname}".`,
    );
  }

  if (!allowPrivateWebhooks()) {
    const blocked = addresses.find((entry) =>
      isPrivateOrReservedIp(entry.address),
    );
    if (blocked) {
      throw new WebhookBlockedError(
        "blocked_address",
        `Webhook target "${hostname}" resolves to a private, loopback, link-local, or reserved address.`,
      );
    }
  }

  return { url, hostname, port, addresses };
};

export const validateWebhookUrl = async (
  rawUrl: string,
): Promise<{ ok: true } | { ok: false; error: string }> => {
  try {
    await resolveWebhookTarget(rawUrl);
    return { ok: true };
  } catch (err) {
    if (err instanceof WebhookBlockedError) {
      return { ok: false, error: err.message };
    }
    throw err;
  }
};

const sanitizeHeaders = (
  headers: Record<string, string> | undefined,
  host: string,
): Record<string, string> => {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers ?? {})) {
    if (typeof value !== "string") continue;
    const lower = key.toLowerCase();
    if (
      lower === "host" ||
      lower === "content-length" ||
      lower === "transfer-encoding"
    ) {
      continue;
    }
    result[key] = value;
  }
  result.Host = host;
  return result;
};

const requestPinnedAddress = (params: {
  target: WebhookTarget;
  address: ResolvedAddress;
  method: string;
  headers: Record<string, string>;
  body?: string | Buffer;
  signal: AbortSignal;
  maxResponseBytes: number;
}): Promise<{
  statusCode: number;
  headers: IncomingHttpHeaders;
  body: string;
}> => {
  const { target, address } = params;
  const isHttps = target.url.protocol === "https:";
  const hostIsIpLiteral = net.isIP(target.hostname) !== 0;

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (
      err: Error | null,
      value?: {
        statusCode: number;
        headers: IncomingHttpHeaders;
        body: string;
      },
    ) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else if (value) resolve(value);
    };

    const requestOptions: https.RequestOptions = {
      host: address.address,
      family: address.family,
      port: target.port,
      path: `${target.url.pathname}${target.url.search}`,
      method: params.method,
      headers: params.headers,
      signal: params.signal,
      ...(isHttps ?
        {
          servername: hostIsIpLiteral ? undefined : target.hostname,
          rejectUnauthorized: true,
        }
      : {}),
    };

    const transport = isHttps ? https : http;
    const req = transport.request(requestOptions, (res) => {
      const chunks: Buffer[] = [];
      let received = 0;
      res.on("data", (chunk: Buffer) => {
        if (received >= params.maxResponseBytes) return;
        const remaining = params.maxResponseBytes - received;
        const slice =
          chunk.length > remaining ? chunk.subarray(0, remaining) : chunk;
        chunks.push(slice);
        received += slice.length;
      });
      res.on("end", () => {
        finish(null, {
          statusCode: res.statusCode ?? 0,
          headers: res.headers,
          body: Buffer.concat(chunks).toString("utf8"),
        });
      });
      res.on("error", (err) => finish(err));
    });

    req.on("error", (err) => finish(err));
    if (params.body !== undefined) {
      req.write(params.body);
    }
    req.end();
  });
};

const requestWithFallback = async (params: {
  target: WebhookTarget;
  method: string;
  headers: Record<string, string>;
  body?: string | Buffer;
  timeoutMs: number;
  maxResponseBytes: number;
}) => {
  const ordered = [...params.target.addresses].sort(
    (left, right) => left.family - right.family,
  );
  const signal = AbortSignal.timeout(params.timeoutMs);
  let lastError: Error | null = null;
  for (const address of ordered) {
    if (signal.aborted) break;
    try {
      return await requestPinnedAddress({ ...params, address, signal });
    } catch (err) {
      if (signal.aborted) {
        throw new WebhookBlockedError(
          "timeout",
          `Webhook request timed out after ${params.timeoutMs}ms.`,
        );
      }
      lastError = err instanceof Error ? err : new Error("Network error");
    }
  }
  if (signal.aborted) {
    throw new WebhookBlockedError(
      "timeout",
      `Webhook request timed out after ${params.timeoutMs}ms.`,
    );
  }
  throw new WebhookBlockedError(
    "network_error",
    lastError?.message || "Failed to reach webhook target.",
  );
};

export const safeWebhookFetch = async (
  params: SafeWebhookRequest,
): Promise<SafeWebhookResponse> => {
  const timeoutMs = params.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRedirects = params.maxRedirects ?? DEFAULT_MAX_REDIRECTS;
  const maxResponseBytes =
    params.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES;

  let currentUrl = params.url;
  let method = (params.method ?? "GET").toUpperCase();
  let body = params.body;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const target = await resolveWebhookTarget(currentUrl);
    const headers = sanitizeHeaders(params.headers, target.url.host);
    const response = await requestWithFallback({
      target,
      method,
      headers,
      body: method === "GET" || method === "HEAD" ? undefined : body,
      timeoutMs,
      maxResponseBytes,
    });

    const location = response.headers.location;
    if (REDIRECT_STATUSES.has(response.statusCode) && location) {
      if (hop === maxRedirects) {
        throw new WebhookBlockedError(
          "too_many_redirects",
          `Webhook target exceeded ${maxRedirects} redirects.`,
        );
      }
      const nextUrl = new URL(location, target.url);
      if (
        response.statusCode === 303 ||
        ((response.statusCode === 301 || response.statusCode === 302) &&
          method === "POST")
      ) {
        method = "GET";
        body = undefined;
      }
      currentUrl = nextUrl.toString();
      continue;
    }

    return { ...response, url: target.url.toString() };
  }

  throw new WebhookBlockedError(
    "too_many_redirects",
    `Webhook target exceeded ${maxRedirects} redirects.`,
  );
};
