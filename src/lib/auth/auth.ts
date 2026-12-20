import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, twoFactor, username } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import prisma from "@/lib/dbClient/prisma";
import { serverEnv } from "@/lib/env/serverEnv";
import { hashPasswordArgon2, verifyPasswordArgon2 } from "./argon2";
import { generateUniqueUid, isValidUid } from "./uid";

const parseTrustedOrigins = (): string[] => {
  const raw = serverEnv.BETTER_AUTH_ALLOWED_ORIGINS ?? "";
  const list = raw
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => {
      if (!entry || entry.includes("X")) return false;
      try {
        new URL(entry);
        return true;
      } catch {
        return false;
      }
    });
  if (!list.includes(serverEnv.BETTER_AUTH_URL)) {
    list.push(serverEnv.BETTER_AUTH_URL);
  }
  return list;
};

const resolveRpId = (): string => {
  try {
    return new URL(serverEnv.BETTER_AUTH_URL).hostname;
  } catch {
    return "localhost";
  }
};

export const auth = betterAuth({
  appName: "KeyStack",
  baseURL: serverEnv.BETTER_AUTH_URL,
  secret: serverEnv.BETTER_AUTH_SECRET,
  trustedOrigins: parseTrustedOrigins(),
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    password: {
      hash: async (password) => await hashPasswordArgon2(password),
      verify: async ({ hash, password }) =>
        await verifyPasswordArgon2(hash, password),
    },
  },
  user: {
    additionalFields: {
      uid: {
        type: "string",
        required: false,
        unique: true,
        input: false,
        returned: true,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const setting = await prisma.instanceSetting.findUnique({
          where: { id: "default" },
          select: { publicRegistrationEnabled: true },
        });
        if (setting && !setting.publicRegistrationEnabled) {
          throw new APIError("FORBIDDEN", {
            message:
              "Public registration is currently disabled by the administrator.",
          });
        }
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const existingUid =
            typeof user.uid === "string" && isValidUid(user.uid)
              ? user.uid
              : await generateUniqueUid();
          const role = user.role === "admin" ? "admin" : "user";
          return {
            data: {
              ...user,
              uid: existingUid,
              role,
            },
          };
        },
      },
      update: {
        before: async (data) => {
          const sanitized = { ...data };
          if ("uid" in sanitized) {
            delete sanitized.uid;
          }
          if (
            "role" in sanitized &&
            sanitized.role !== "admin" &&
            sanitized.role !== "user"
          ) {
            sanitized.role = "user";
          }
          return { data: sanitized };
        },
      },
    },
  },
  plugins: [
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
    }),
    username({
      minUsernameLength: 3,
      maxUsernameLength: 30,
    }),
    twoFactor({
      issuer: "KeyStack",
    }),
    passkey({
      rpID: resolveRpId(),
      rpName: "KeyStack",
      origin: serverEnv.BETTER_AUTH_URL,
    }),
    nextCookies(),
  ],
});

export type AuthSession = typeof auth.$Infer.Session;
export type AuthUser = typeof auth.$Infer.Session.user;
