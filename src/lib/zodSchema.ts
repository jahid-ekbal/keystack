import z from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, { error: "Enter your email or username" }),
  password: z
    .string()
    .min(8, { error: "Password must be at least 8 characters" }),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { error: "Name must be at least 2 characters" })
      .max(80, { error: "Name must be at most 80 characters" }),
    username: z
      .string()
      .trim()
      .min(3, { error: "Username must be at least 3 characters" })
      .max(30, { error: "Username must be at most 30 characters" })
      .regex(/^[a-zA-Z0-9_.-]+$/, {
        error: "Only letters, numbers, underscores, dots, and hyphens allowed",
      }),
    email: z.email({ error: "Enter a valid email address" }),
    password: z
      .string()
      .min(8, { error: "Password must be at least 8 characters" })
      .max(128, { error: "Password is too long" }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const profileUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: "Name must be at least 2 characters" })
    .max(80),
  username: z
    .string()
    .trim()
    .min(3, { error: "Username must be at least 3 characters" })
    .max(30)
    .regex(/^[a-zA-Z0-9_.-]+$/, {
      error: "Only letters, numbers, underscores, dots, and hyphens allowed",
    }),
});
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, { error: "Current password is required" }),
    newPassword: z
      .string()
      .min(8, { error: "New password must be at least 8 characters" })
      .max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    error: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const createAppSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: "Application name must be at least 2 characters" })
    .max(64, { error: "Application name must be at most 64 characters" }),
  version: z
    .string()
    .trim()
    .min(1, { error: "Version is required" })
    .max(32),
  hwidLockEnabled: z.boolean(),
  hwidResetCooldownHours: z.number().int().min(0).max(720),
  maxSeatsDefault: z.number().int().min(1).max(1000),
  sessionDurationMinutes: z.number().int().min(5).max(43200),
  logRetentionDays: z.union([z.literal(7), z.literal(14), z.literal(30)]),
  ed25519Enabled: z.boolean(),
  antiReplayWindowSec: z.number().int().min(10).max(300),
  offlineLicEnabled: z.boolean(),
  offlineGraceHours: z.number().int().min(1).max(720),
  multiDeviceEnabled: z.boolean(),
  binaryHashCheckEnabled: z.boolean(),
  featureFlagsEnabled: z.boolean(),
  outboundWebhooksEnabled: z.boolean(),
});
export type CreateAppInput = z.infer<typeof createAppSchema>;

export const updateAppSettingsSchema = createAppSchema.extend({
  paused: z.boolean(),
  pauseMessage: z.string().max(240),
  autoUpdateUrl: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { error: "Enter a valid HTTP or HTTPS URL" },
    ),
});
export type UpdateAppSettingsInput = z.infer<typeof updateAppSettingsSchema>;

export const createSubscriptionSchema = z.object({
  name: z.string().trim().min(2).max(48),
  level: z.number().int().min(0).max(1000),
  description: z.string().max(200),
});
export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;

export const generateLicensesSchema = z.object({
  subscriptionId: z.string().min(1, { error: "Select a subscription tier" }),
  count: z.number().int().min(1).max(500),
  mask: z
    .string()
    .trim()
    .min(4, { error: "Mask must be at least 4 characters" })
    .max(64)
    .refine((m) => m.includes("*") || m.includes("#") || m.includes("@"), {
      error: "Mask must contain at least one wildcard (*, #, or @)",
    }),
  charset: z.enum(["alnum", "alpha", "numeric", "hex"]),
  casing: z.enum(["upper", "lower", "mixed"]),
  durationValue: z.number().int().min(1).max(9999),
  durationUnit: z.enum([
    "seconds",
    "minutes",
    "hours",
    "days",
    "weeks",
    "months",
    "years",
    "lifetime",
  ]),
  maxSeats: z.number().int().min(1).max(1000),
  note: z.string().max(160),
  isTrial: z.boolean(),
});
export type GenerateLicensesInput = z.infer<typeof generateLicensesSchema>;

export const createEndUserSchema = z.object({
  username: z.string().trim().min(3).max(48),
  password: z.string().min(6).max(128),
  subscriptionId: z.string().min(1, { error: "Select a subscription" }),
  durationValue: z.number().int().min(1).max(9999),
  durationUnit: z.enum([
    "seconds",
    "minutes",
    "hours",
    "days",
    "weeks",
    "months",
    "years",
    "lifetime",
  ]),
});
export type CreateEndUserInput = z.infer<typeof createEndUserSchema>;

export const blacklistSchema = z.object({
  type: z.enum(["ip", "hwid", "username", "country"]),
  value: z.string().trim().min(1).max(160),
  reason: z.string().max(200).optional().default(""),
});
export type BlacklistInput = z.infer<typeof blacklistSchema>;

export const ipWhitelistSchema = z.object({
  ipCidr: z.string().trim().min(1).max(64),
  note: z.string().max(160).optional().default(""),
});
export type IpWhitelistInput = z.infer<typeof ipWhitelistSchema>;

export const binaryHashSchema = z.object({
  sha256: z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F]{64}$/, {
      error: "Must be a valid 64-char SHA-256 hex digest",
    }),
  label: z.string().max(80).optional().default(""),
  version: z.string().max(32).optional().default(""),
});
export type BinaryHashInput = z.infer<typeof binaryHashSchema>;

export const appVariableSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-zA-Z0-9_.-]+$/, { error: "Use letters, numbers, _, ., -" }),
  value: z.string().max(8192),
  authenticatedOnly: z.boolean().default(true),
});
export type AppVariableInput = z.infer<typeof appVariableSchema>;

export const featureFlagSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-zA-Z0-9_.-]+$/, { error: "Use letters, numbers, _, ., -" }),
  enabled: z.boolean().default(true),
  killSwitch: z.boolean().default(false),
  description: z.string().max(240).optional().default(""),
  minVersion: z.string().max(32).optional().default(""),
  payloadJson: z.string().optional().default(""),
});
export type FeatureFlagInput = z.infer<typeof featureFlagSchema>;

const httpUrlSchema = z
  .url({ error: "Enter a valid destination URL" })
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { error: "Destination URL must use http:// or https://" },
  );

export const proxyWebhookSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .max(48)
    .regex(/^[a-zA-Z0-9_.-]+$/, { error: "Use letters, numbers, _, ., -" }),
  url: httpUrlSchema,
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).default("POST"),
  defaultHeadersJson: z.string().optional().default(""),
  authenticatedOnly: z.boolean().default(true),
});
export type ProxyWebhookInput = z.infer<typeof proxyWebhookSchema>;

export const outboundWebhookSchema = z.object({
  name: z.string().trim().min(2).max(64),
  url: httpUrlSchema,
  events: z.array(z.string()).min(1, { error: "Select at least one event" }),
  maxRetries: z.number().int().min(0).max(5).default(3),
  active: z.boolean().default(true),
});
export type OutboundWebhookInput = z.infer<typeof outboundWebhookSchema>;

export const adminCreateUserSchema = z.object({
  name: z.string().trim().min(2).max(80),
  username: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_.-]+$/),
  email: z.email(),
  password: z.string().min(8).max(128),
  role: z.enum(["admin", "user"]),
});
export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;

export const adminResetPasswordSchema = z.object({
  newPassword: z.string().min(8).max(128),
});
export type AdminResetPasswordInput = z.infer<typeof adminResetPasswordSchema>;

export const instanceSettingsSchema = z.object({
  publicRegistrationEnabled: z.boolean(),
  defaultLogRetentionDays: z.union([
    z.literal(7),
    z.literal(14),
    z.literal(30),
  ]),
});
export type InstanceSettingsInput = z.infer<typeof instanceSettingsSchema>;
