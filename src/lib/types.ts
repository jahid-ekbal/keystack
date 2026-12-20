import { ReactNode } from "react";

export type LayoutProps = {
  children: ReactNode;
};

export type AppRole = "admin" | "user";

export interface ActiveAppSummary {
  id: string;
  name: string;
  ownerUid: string;
  version: string;
  paused: boolean;
  ed25519Enabled: boolean;
  offlineLicEnabled: boolean;
  multiDeviceEnabled: boolean;
  binaryHashCheckEnabled: boolean;
  featureFlagsEnabled: boolean;
  outboundWebhooksEnabled: boolean;
}

export const OUTBOUND_WEBHOOK_EVENTS = [
  "license.activated",
  "license.upgraded",
  "user.registered",
  "user.login",
  "user.banned",
  "hwid.mismatch",
  "binary.hash_rejected",
  "session.revoked",
  "app.paused",
] as const;

export type OutboundWebhookEvent = (typeof OUTBOUND_WEBHOOK_EVENTS)[number];
