import { createEnv } from "@t3-oss/env-nextjs";
import z from "zod";

const postgresUrlSchema = z
  .string()
  .min(1, { error: "Database URL is required" })
  .refine(
    (val) => val.startsWith("postgres://") || val.startsWith("postgresql://"),
    { error: "Database URL must start with postgres:// or postgresql://" },
  );

export const serverEnv = createEnv({
  server: {
    DATABASE_URL: postgresUrlSchema,
    DIRECT_URL: postgresUrlSchema.optional(),
    NEXT_TELEMETRY_DISABLED: z.enum(["1", "0"]).optional(),
    CHECKPOINT_DISABLE: z.enum(["1", "0"]).optional(),

    BETTER_AUTH_SECRET: z
      .string()
      .min(32, { error: "BETTER_AUTH_SECRET must be at least 32 characters" }),
    BETTER_AUTH_URL: z.url({ error: "BETTER_AUTH_URL must be a valid URL" }),
    BETTER_AUTH_ALLOWED_ORIGINS: z.string().optional(),
    BETTER_AUTH_TELEMETRY: z.enum(["1", "0"]).optional(),

    KEYSTACK_ENCRYPTION_KEY: z.string().regex(/^[0-9a-fA-F]{64}$/, {
      error: "KEYSTACK_ENCRYPTION_KEY must be 64 hex characters (32 bytes)",
    }),
    CRON_SECRET: z
      .string()
      .min(16, { error: "CRON_SECRET must be at least 16 characters" }),

    S3_ENDPOINT: z.url().optional(),
    S3_REGION: z.string().min(1).default("eu-central-003"),
    S3_ACCESS_KEY_ID: z.string().optional().default(""),
    S3_SECRET_ACCESS_KEY: z.string().optional().default(""),
    S3_BUCKET_NAME: z.string().optional().default(""),
    S3_PUBLIC_URL: z.url().optional(),

    // Opt-in only for local webhook testing; keep unset in production.
    KEYSTACK_ALLOW_PRIVATE_WEBHOOKS: z.enum(["1", "0"]).optional(),

    SEED_ADMIN_EMAIL: z.email().default("admin@keystack.app"),
    SEED_ADMIN_USERNAME: z.string().min(3).default("admin"),
    SEED_ADMIN_NAME: z.string().min(1).default("KeyStack Admin"),
    SEED_ADMIN_PASSWORD: z
      .string()
      .min(8)
      .default("keystack.SEED_ADMIN_PASSWORD"),

    SEED_USER_EMAIL: z.email().default("demo@keystack.app"),
    SEED_USER_USERNAME: z.string().min(3).default("demouser"),
    SEED_USER_NAME: z.string().min(1).default("Demo Developer"),
    SEED_USER_PASSWORD: z
      .string()
      .min(8)
      .default("keystack.SEED_USER_PASSWORD"),
  },
  experimental__runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
