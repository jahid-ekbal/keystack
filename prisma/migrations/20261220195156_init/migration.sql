-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('admin', 'user');

-- CreateEnum
CREATE TYPE "DurationUnit" AS ENUM ('seconds', 'minutes', 'hours', 'days', 'weeks', 'months', 'years', 'lifetime');

-- CreateEnum
CREATE TYPE "LicenseStatus" AS ENUM ('unused', 'used', 'expired', 'banned', 'paused');

-- CreateEnum
CREATE TYPE "BlacklistType" AS ENUM ('ip', 'hwid', 'username', 'country');

-- CreateEnum
CREATE TYPE "HttpMethod" AS ENUM ('GET', 'POST', 'PUT', 'PATCH', 'DELETE');

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "username" TEXT,
    "displayUsername" TEXT,
    "uid" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'user',
    "banned" BOOLEAN NOT NULL DEFAULT false,
    "banReason" TEXT,
    "banExpires" TIMESTAMP(3),
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,
    "impersonatedBy" TEXT,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "twoFactor" (
    "id" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "backupCodes" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT true,
    "failedVerificationCount" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),

    CONSTRAINT "twoFactor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "passkey" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "publicKey" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "credentialID" TEXT NOT NULL,
    "counter" INTEGER NOT NULL,
    "deviceType" TEXT NOT NULL,
    "backedUp" BOOLEAN NOT NULL,
    "transports" TEXT,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "aaguid" TEXT,

    CONSTRAINT "passkey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instance_setting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "publicRegistrationEnabled" BOOLEAN NOT NULL DEFAULT true,
    "defaultLogRetentionDays" INTEGER NOT NULL DEFAULT 14,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "instance_setting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_audit_log" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT,
    "targetId" TEXT,
    "metadata" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "ownerUid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "secretEncrypted" TEXT NOT NULL,
    "secretHash" TEXT NOT NULL,
    "secretPrefix" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.0.0',
    "paused" BOOLEAN NOT NULL DEFAULT false,
    "pauseMessage" TEXT,
    "autoUpdateUrl" TEXT,
    "hwidLockEnabled" BOOLEAN NOT NULL DEFAULT true,
    "hwidResetCooldownHours" INTEGER NOT NULL DEFAULT 24,
    "maxSeatsDefault" INTEGER NOT NULL DEFAULT 1,
    "sessionDurationMinutes" INTEGER NOT NULL DEFAULT 60,
    "logRetentionDays" INTEGER NOT NULL DEFAULT 14,
    "ed25519Enabled" BOOLEAN NOT NULL DEFAULT false,
    "ed25519PublicKey" TEXT,
    "ed25519PrivateKeyEncrypted" TEXT,
    "antiReplayWindowSec" INTEGER NOT NULL DEFAULT 60,
    "offlineLicEnabled" BOOLEAN NOT NULL DEFAULT false,
    "offlineGraceHours" INTEGER NOT NULL DEFAULT 48,
    "multiDeviceEnabled" BOOLEAN NOT NULL DEFAULT false,
    "binaryHashCheckEnabled" BOOLEAN NOT NULL DEFAULT false,
    "featureFlagsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "outboundWebhooksEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "license" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "mask" TEXT NOT NULL,
    "durationValue" INTEGER NOT NULL DEFAULT 30,
    "durationUnit" "DurationUnit" NOT NULL DEFAULT 'days',
    "maxSeats" INTEGER NOT NULL DEFAULT 1,
    "status" "LicenseStatus" NOT NULL DEFAULT 'unused',
    "note" TEXT,
    "isTrial" BOOLEAN NOT NULL DEFAULT false,
    "usedByEndUserId" TEXT,
    "usedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "license_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "end_user" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "hwid" TEXT,
    "hwidResetAt" TIMESTAMP(3),
    "ip" TEXT,
    "countryCode" TEXT,
    "banned" BOOLEAN NOT NULL DEFAULT false,
    "banReason" TEXT,
    "paused" BOOLEAN NOT NULL DEFAULT false,
    "isTrialUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastLoginAt" TIMESTAMP(3),

    CONSTRAINT "end_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "end_user_subscription" (
    "id" TEXT NOT NULL,
    "endUserId" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "end_user_subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "end_user_device" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "endUserId" TEXT NOT NULL,
    "licenseId" TEXT,
    "hwid" TEXT NOT NULL,
    "deviceLabel" TEXT,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "end_user_device_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_session" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "endUserId" TEXT,
    "tokenHash" TEXT NOT NULL,
    "hwid" TEXT,
    "ip" TEXT,
    "version" TEXT,
    "validated" BOOLEAN NOT NULL DEFAULT false,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "lastHeartbeatAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blacklist_entry" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "type" "BlacklistType" NOT NULL,
    "value" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blacklist_entry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ip_whitelist_entry" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "ipCidr" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ip_whitelist_entry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "binary_hash" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "label" TEXT,
    "version" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "binary_hash_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_variable" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "authenticatedOnly" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_variable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "end_user_variable" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "endUserId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "end_user_variable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feature_flag" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "killSwitch" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "minVersion" TEXT,
    "payload" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feature_flag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "protected_file" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "b2Key" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "contentType" TEXT NOT NULL,
    "sha256" TEXT,
    "minSubLevel" INTEGER NOT NULL DEFAULT 0,
    "downloadCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "protected_file_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proxy_webhook" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "urlEncrypted" TEXT NOT NULL,
    "method" "HttpMethod" NOT NULL DEFAULT 'POST',
    "defaultHeadersEncrypted" TEXT,
    "authenticatedOnly" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "proxy_webhook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbound_webhook" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "urlEncrypted" TEXT NOT NULL,
    "signingSecretEncrypted" TEXT NOT NULL,
    "events" TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "outbound_webhook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_delivery" (
    "id" TEXT NOT NULL,
    "outboundWebhookId" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "statusCode" INTEGER,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "success" BOOLEAN NOT NULL DEFAULT false,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webhook_delivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_nonce" (
    "appId" TEXT NOT NULL,
    "nonce" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "api_nonce_pkey" PRIMARY KEY ("appId","nonce")
);

-- CreateTable
CREATE TABLE "rate_limit_bucket" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_limit_bucket_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "app_audit_log" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "endUserId" TEXT,
    "event" TEXT NOT NULL,
    "ip" TEXT,
    "hwid" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "user_username_key" ON "user"("username");

-- CreateIndex
CREATE UNIQUE INDEX "user_uid_key" ON "user"("uid");

-- CreateIndex
CREATE INDEX "user_uid_idx" ON "user"("uid");

-- CreateIndex
CREATE INDEX "user_role_idx" ON "user"("role");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE INDEX "session_userId_idx" ON "session"("userId");

-- CreateIndex
CREATE INDEX "account_userId_idx" ON "account"("userId");

-- CreateIndex
CREATE INDEX "verification_identifier_idx" ON "verification"("identifier");

-- CreateIndex
CREATE INDEX "twoFactor_secret_idx" ON "twoFactor"("secret");

-- CreateIndex
CREATE INDEX "twoFactor_userId_idx" ON "twoFactor"("userId");

-- CreateIndex
CREATE INDEX "passkey_userId_idx" ON "passkey"("userId");

-- CreateIndex
CREATE INDEX "passkey_credentialID_idx" ON "passkey"("credentialID");

-- CreateIndex
CREATE INDEX "platform_audit_log_createdAt_idx" ON "platform_audit_log"("createdAt");

-- CreateIndex
CREATE INDEX "platform_audit_log_actorId_idx" ON "platform_audit_log"("actorId");

-- CreateIndex
CREATE INDEX "platform_audit_log_action_idx" ON "platform_audit_log"("action");

-- CreateIndex
CREATE INDEX "application_ownerId_idx" ON "application"("ownerId");

-- CreateIndex
CREATE INDEX "application_ownerUid_idx" ON "application"("ownerUid");

-- CreateIndex
CREATE UNIQUE INDEX "application_ownerUid_name_key" ON "application"("ownerUid", "name");

-- CreateIndex
CREATE UNIQUE INDEX "application_ownerUid_slug_key" ON "application"("ownerUid", "slug");

-- CreateIndex
CREATE INDEX "subscription_appId_idx" ON "subscription"("appId");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_appId_name_key" ON "subscription"("appId", "name");

-- CreateIndex
CREATE INDEX "license_appId_status_idx" ON "license"("appId", "status");

-- CreateIndex
CREATE INDEX "license_subscriptionId_idx" ON "license"("subscriptionId");

-- CreateIndex
CREATE INDEX "license_usedByEndUserId_idx" ON "license"("usedByEndUserId");

-- CreateIndex
CREATE UNIQUE INDEX "license_appId_key_key" ON "license"("appId", "key");

-- CreateIndex
CREATE INDEX "end_user_appId_idx" ON "end_user"("appId");

-- CreateIndex
CREATE INDEX "end_user_appId_hwid_idx" ON "end_user"("appId", "hwid");

-- CreateIndex
CREATE UNIQUE INDEX "end_user_appId_username_key" ON "end_user"("appId", "username");

-- CreateIndex
CREATE INDEX "end_user_subscription_subscriptionId_idx" ON "end_user_subscription"("subscriptionId");

-- CreateIndex
CREATE UNIQUE INDEX "end_user_subscription_endUserId_subscriptionId_key" ON "end_user_subscription"("endUserId", "subscriptionId");

-- CreateIndex
CREATE INDEX "end_user_device_appId_idx" ON "end_user_device"("appId");

-- CreateIndex
CREATE INDEX "end_user_device_licenseId_idx" ON "end_user_device"("licenseId");

-- CreateIndex
CREATE UNIQUE INDEX "end_user_device_endUserId_hwid_key" ON "end_user_device"("endUserId", "hwid");

-- CreateIndex
CREATE UNIQUE INDEX "app_session_tokenHash_key" ON "app_session"("tokenHash");

-- CreateIndex
CREATE INDEX "app_session_appId_expiresAt_idx" ON "app_session"("appId", "expiresAt");

-- CreateIndex
CREATE INDEX "app_session_endUserId_idx" ON "app_session"("endUserId");

-- CreateIndex
CREATE INDEX "blacklist_entry_appId_type_idx" ON "blacklist_entry"("appId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "blacklist_entry_appId_type_value_key" ON "blacklist_entry"("appId", "type", "value");

-- CreateIndex
CREATE INDEX "ip_whitelist_entry_appId_idx" ON "ip_whitelist_entry"("appId");

-- CreateIndex
CREATE UNIQUE INDEX "ip_whitelist_entry_appId_ipCidr_key" ON "ip_whitelist_entry"("appId", "ipCidr");

-- CreateIndex
CREATE INDEX "binary_hash_appId_active_idx" ON "binary_hash"("appId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "binary_hash_appId_sha256_key" ON "binary_hash"("appId", "sha256");

-- CreateIndex
CREATE INDEX "app_variable_appId_idx" ON "app_variable"("appId");

-- CreateIndex
CREATE UNIQUE INDEX "app_variable_appId_key_key" ON "app_variable"("appId", "key");

-- CreateIndex
CREATE INDEX "end_user_variable_appId_idx" ON "end_user_variable"("appId");

-- CreateIndex
CREATE UNIQUE INDEX "end_user_variable_endUserId_key_key" ON "end_user_variable"("endUserId", "key");

-- CreateIndex
CREATE INDEX "feature_flag_appId_idx" ON "feature_flag"("appId");

-- CreateIndex
CREATE UNIQUE INDEX "feature_flag_appId_key_key" ON "feature_flag"("appId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "protected_file_b2Key_key" ON "protected_file"("b2Key");

-- CreateIndex
CREATE INDEX "protected_file_appId_idx" ON "protected_file"("appId");

-- CreateIndex
CREATE INDEX "proxy_webhook_appId_idx" ON "proxy_webhook"("appId");

-- CreateIndex
CREATE UNIQUE INDEX "proxy_webhook_appId_name_key" ON "proxy_webhook"("appId", "name");

-- CreateIndex
CREATE INDEX "outbound_webhook_appId_active_idx" ON "outbound_webhook"("appId", "active");

-- CreateIndex
CREATE INDEX "webhook_delivery_outboundWebhookId_createdAt_idx" ON "webhook_delivery"("outboundWebhookId", "createdAt");

-- CreateIndex
CREATE INDEX "webhook_delivery_createdAt_idx" ON "webhook_delivery"("createdAt");

-- CreateIndex
CREATE INDEX "api_nonce_expiresAt_idx" ON "api_nonce"("expiresAt");

-- CreateIndex
CREATE INDEX "rate_limit_bucket_resetAt_idx" ON "rate_limit_bucket"("resetAt");

-- CreateIndex
CREATE INDEX "app_audit_log_appId_createdAt_idx" ON "app_audit_log"("appId", "createdAt");

-- CreateIndex
CREATE INDEX "app_audit_log_createdAt_idx" ON "app_audit_log"("createdAt");

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "twoFactor" ADD CONSTRAINT "twoFactor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "passkey" ADD CONSTRAINT "passkey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_audit_log" ADD CONSTRAINT "platform_audit_log_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application" ADD CONSTRAINT "application_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "license" ADD CONSTRAINT "license_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "license" ADD CONSTRAINT "license_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "subscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "license" ADD CONSTRAINT "license_usedByEndUserId_fkey" FOREIGN KEY ("usedByEndUserId") REFERENCES "end_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "end_user" ADD CONSTRAINT "end_user_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "end_user_subscription" ADD CONSTRAINT "end_user_subscription_endUserId_fkey" FOREIGN KEY ("endUserId") REFERENCES "end_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "end_user_subscription" ADD CONSTRAINT "end_user_subscription_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "subscription"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "end_user_device" ADD CONSTRAINT "end_user_device_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "end_user_device" ADD CONSTRAINT "end_user_device_endUserId_fkey" FOREIGN KEY ("endUserId") REFERENCES "end_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "end_user_device" ADD CONSTRAINT "end_user_device_licenseId_fkey" FOREIGN KEY ("licenseId") REFERENCES "license"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_session" ADD CONSTRAINT "app_session_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_session" ADD CONSTRAINT "app_session_endUserId_fkey" FOREIGN KEY ("endUserId") REFERENCES "end_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blacklist_entry" ADD CONSTRAINT "blacklist_entry_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ip_whitelist_entry" ADD CONSTRAINT "ip_whitelist_entry_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "binary_hash" ADD CONSTRAINT "binary_hash_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_variable" ADD CONSTRAINT "app_variable_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "end_user_variable" ADD CONSTRAINT "end_user_variable_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "end_user_variable" ADD CONSTRAINT "end_user_variable_endUserId_fkey" FOREIGN KEY ("endUserId") REFERENCES "end_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feature_flag" ADD CONSTRAINT "feature_flag_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "protected_file" ADD CONSTRAINT "protected_file_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proxy_webhook" ADD CONSTRAINT "proxy_webhook_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outbound_webhook" ADD CONSTRAINT "outbound_webhook_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_delivery" ADD CONSTRAINT "webhook_delivery_outboundWebhookId_fkey" FOREIGN KEY ("outboundWebhookId") REFERENCES "outbound_webhook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_nonce" ADD CONSTRAINT "api_nonce_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_audit_log" ADD CONSTRAINT "app_audit_log_appId_fkey" FOREIGN KEY ("appId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_audit_log" ADD CONSTRAINT "app_audit_log_endUserId_fkey" FOREIGN KEY ("endUserId") REFERENCES "end_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
