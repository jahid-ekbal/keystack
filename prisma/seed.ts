import "dotenv/config";
import crypto from "node:crypto";
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { hash } from "@node-rs/argon2";

const rawDatabaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!rawDatabaseUrl) {
  throw new Error("DATABASE_URL is required to run seed.ts");
}

const normalizeConnectionString = (rawUrl: string): string => {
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

const pool = new Pool({
  connectionString: normalizeConnectionString(rawDatabaseUrl),
  max: 2,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const hashArgon2 = async (password: string): Promise<string> => {
  return await hash(password, {
    algorithm: 2,
    memoryCost: 19456,
    timeCost: 2,
    outputLen: 32,
    parallelism: 1,
  });
};

const generateUniqueUid = async (): Promise<string> => {
  for (let i = 0; i < 12; i++) {
    const candidate = String(crypto.randomInt(100_000_000, 1_000_000_000));
    const existing = await prisma.user.findUnique({
      where: { uid: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }
  throw new Error("Could not generate unique UID during seed");
};

const upsertSeedUser = async (params: {
  email: string;
  username: string;
  name: string;
  password: string;
  role: "admin" | "user";
}) => {
  const normalizedEmail = params.email.trim().toLowerCase();
  const normalizedUsername = params.username.trim().toLowerCase();
  const passwordHash = await hashArgon2(params.password);

  // Look up by email or username so env changes do not collide on unique constraints
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: normalizedEmail }, { username: normalizedUsername }],
    },
    include: { accounts: true },
  });

  if (existing) {
    const emailConflict =
      existing.email !== normalizedEmail
        ? await prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: { id: true },
          })
        : null;
    const usernameConflict =
      existing.username !== normalizedUsername
        ? await prisma.user.findUnique({
            where: { username: normalizedUsername },
            select: { id: true },
          })
        : null;

    const updatedUser = await prisma.user.update({
      where: { id: existing.id },
      data: {
        name: params.name,
        email: emailConflict ? existing.email : normalizedEmail,
        emailVerified: true,
        username: usernameConflict ? existing.username : normalizedUsername,
        displayUsername: usernameConflict
          ? existing.displayUsername ?? params.username
          : params.username,
        role: params.role,
        banned: false,
        banReason: null,
        banExpires: null,
      },
    });
    const credAccount = existing.accounts.find(
      (a) => a.providerId === "credential",
    );
    if (credAccount) {
      await prisma.account.update({
        where: { id: credAccount.id },
        data: { password: passwordHash, accountId: updatedUser.id },
      });
    } else {
      await prisma.account.create({
        data: {
          id: crypto.randomUUID(),
          accountId: updatedUser.id,
          providerId: "credential",
          userId: updatedUser.id,
          password: passwordHash,
        },
      });
    }
    return updatedUser;
  }

  const userId = crypto.randomUUID();
  const uid = await generateUniqueUid();

  return await prisma.user.create({
    data: {
      id: userId,
      name: params.name,
      email: normalizedEmail,
      emailVerified: true,
      username: normalizedUsername,
      displayUsername: params.username,
      uid,
      role: params.role,
      banned: false,
      accounts: {
        create: {
          id: crypto.randomUUID(),
          accountId: userId,
          providerId: "credential",
          password: passwordHash,
        },
      },
    },
  });
};

const main = async () => {
  await prisma.instanceSetting.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      publicRegistrationEnabled: true,
      defaultLogRetentionDays: 14,
    },
    update: {},
  });

  const adminUser = await upsertSeedUser({
    email: process.env.SEED_ADMIN_EMAIL || "admin@keystack.app",
    username: process.env.SEED_ADMIN_USERNAME || "admin",
    name: process.env.SEED_ADMIN_NAME || "KeyStack Admin",
    password: process.env.SEED_ADMIN_PASSWORD || "keystack.SEED_ADMIN_PASSWORD",
    role: "admin",
  });

  const demoUser = await upsertSeedUser({
    email: process.env.SEED_USER_EMAIL || "demo@keystack.app",
    username: process.env.SEED_USER_USERNAME || "demouser",
    name: process.env.SEED_USER_NAME || "Demo Developer",
    password: process.env.SEED_USER_PASSWORD || "keystack.SEED_USER_PASSWORD",
    role: "user",
  });

  console.log("Seed complete:");
  console.log(`  Admin: ${adminUser.email} (@${adminUser.username}, UID ${adminUser.uid})`);
  console.log(`  User : ${demoUser.email} (@${demoUser.username}, UID ${demoUser.uid})`);
};

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
