import { PrismaClient } from "@generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { serverEnv } from "../env/serverEnv";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  pgPool?: Pool;
};

/**
 * Normalize legacy `sslmode=require` into explicit `sslmode=verify-full` so
 * `pg-connection-string` v2 does not emit startup deprecation warnings into
 * Next.js dev error overlays while preserving strict TLS verification.
 */
export const normalizePostgresConnectionString = (rawUrl: string): string => {
  try {
    const parsed = new URL(rawUrl);
    const sslMode = parsed.searchParams.get("sslmode");
    const libpqCompat = parsed.searchParams.get("uselibpqcompat");
    if (
      libpqCompat !== "true" &&
      (sslMode === "require" || sslMode === "prefer" || sslMode === "verify-ca")
    ) {
      parsed.searchParams.set("sslmode", "verify-full");
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
};

const pool =
  globalForPrisma.pgPool ??
  new Pool({
    connectionString: normalizePostgresConnectionString(serverEnv.DATABASE_URL),
    max: 10,
  });

const adapter = new PrismaPg(pool);

const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.pgPool = pool;
  globalForPrisma.prisma = prisma;
}

export default prisma;
