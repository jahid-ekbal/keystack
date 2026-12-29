import crypto from "node:crypto";
import { hashPasswordArgon2 } from "@/lib/auth/argon2";
import { generateUniqueUid } from "@/lib/auth/uid";
import prisma from "@/lib/dbClient/prisma";
import { serverEnv } from "@/lib/env/serverEnv";

const globalForSeed = globalThis as unknown as {
  bootstrapSeedPromise?: Promise<void>;
};

export const upsertSeedAccount = async (params: {
  email: string;
  username: string;
  name: string;
  password: string;
  role: "admin" | "user";
}) => {
  const normalizedEmail = params.email.trim().toLowerCase();
  const normalizedUsername = params.username.trim().toLowerCase();
  const passwordHash = await hashPasswordArgon2(params.password);

  // Match by either email or username so env changes never collide on unique constraints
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

const runBootstrapSeed = async (): Promise<void> => {
  try {
    await prisma.instanceSetting.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        publicRegistrationEnabled: true,
        defaultLogRetentionDays: 14,
      },
      update: {},
    });

    const [adminExists, totalUsers] = await Promise.all([
      prisma.user.findFirst({
        where: { role: "admin" },
        select: { id: true },
      }),
      prisma.user.count(),
    ]);

    if (!adminExists) {
      await upsertSeedAccount({
        email: serverEnv.SEED_ADMIN_EMAIL,
        username: serverEnv.SEED_ADMIN_USERNAME,
        name: serverEnv.SEED_ADMIN_NAME,
        password: serverEnv.SEED_ADMIN_PASSWORD,
        role: "admin",
      });
    }

    if (totalUsers === 0) {
      await upsertSeedAccount({
        email: serverEnv.SEED_USER_EMAIL,
        username: serverEnv.SEED_USER_USERNAME,
        name: serverEnv.SEED_USER_NAME,
        password: serverEnv.SEED_USER_PASSWORD,
        role: "user",
      });
    }
  } catch (err) {
    // Allow app build or startup to proceed even if DB is temporarily unreachable
    console.warn("Bootstrap admin seed skipped:", err);
  }
};

/**
 * Ensures at least one administrator account and default instance settings
 * exist on fresh databases without requiring manual `prisma db seed`.
 */
export const ensureBootstrapSeed = async (): Promise<void> => {
  if (!globalForSeed.bootstrapSeedPromise) {
    globalForSeed.bootstrapSeedPromise = runBootstrapSeed().catch(() => {
      globalForSeed.bootstrapSeedPromise = undefined;
    });
  }
  await globalForSeed.bootstrapSeedPromise;
};
