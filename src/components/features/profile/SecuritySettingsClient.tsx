"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Fingerprint, Loader2, Monitor, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcnui/card";
import { Field, FieldLabel } from "@/components/shadcnui/field";
import { Input } from "@/components/shadcnui/input";
import { toast } from "@/components/shadcnui/toast";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { authClient, revokeOtherSessions, revokeSession } from "@/lib/auth/auth-client";
import { formatDateTime } from "@/lib/utils/formatDate";

interface SecuritySettingsClientProps {
  twoFactorEnabled: boolean;
  currentSessionToken: string;
  sessions: Array<{
    id: string;
    token: string;
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: string;
    expiresAt: string;
  }>;
  passkeys: Array<{
    id: string;
    name: string | null;
    deviceType: string;
    createdAt: string | null;
  }>;
}

const formatSessionIp = (ip: string | null): string => {
  if (!ip) return "Unknown IP";
  const clean = ip.trim();
  if (
    clean === "0000:0000:0000:0000:0000:0000:0000:0000" ||
    clean === "::1" ||
    clean === "::" ||
    clean === "127.0.0.1" ||
    clean === "::ffff:127.0.0.1"
  ) {
    return "Localhost";
  }
  return clean;
};

const summarizeUserAgent = (ua: string | null): string => {
  if (!ua) return "Browser session";
  const browser = ua.includes("Edg/")
    ? "Edge"
    : ua.includes("Firefox/")
      ? "Firefox"
      : ua.includes("Chrome/")
        ? "Chrome"
        : ua.includes("Safari/")
          ? "Safari"
          : "Browser";
  const os = ua.includes("Windows")
    ? "Windows"
    : ua.includes("Mac OS X")
      ? "macOS"
      : ua.includes("Linux")
        ? "Linux"
        : ua.includes("Android")
          ? "Android"
          : ua.includes("iPhone") || ua.includes("iPad")
            ? "iOS"
            : "Unknown OS";
  return `${browser} on ${os}`;
};

export const SecuritySettingsClient = ({
  twoFactorEnabled: initialTwoFactor,
  currentSessionToken,
  sessions,
  passkeys,
}: SecuritySettingsClientProps) => {
  const router = useRouter();
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(initialTwoFactor);
  const [password, setPassword] = useState("");
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [verifyCode, setVerifyCode] = useState("");
  const [passkeyName, setPasskeyName] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const handleEnable2fa = async () => {
    if (!password) {
      toast.add({ title: "Password required", description: "Enter your current password." });
      return;
    }
    setBusy("enable2fa");
    try {
      const res = await authClient.twoFactor.enable({ password });
      if (res.error) {
        toast.add({ title: "Failed", description: res.error.message || "Error enabling 2FA." });
        return;
      }
      if ("totpURI" in res.data) {
        setTotpUri(res.data.totpURI);
        setBackupCodes(res.data.backupCodes ?? []);
      }
      setPassword("");
    } finally {
      setBusy(null);
    }
  };

  const handleVerifyEnable2fa = async () => {
    setBusy("verify2fa");
    try {
      const res = await authClient.twoFactor.verifyTotp({ code: verifyCode.trim() });
      if (res.error) {
        toast.add({ title: "Invalid code", description: res.error.message || "Try again." });
        return;
      }
      setTwoFactorEnabled(true);
      setTotpUri(null);
      setVerifyCode("");
      toast.add({ title: "2FA Enabled", description: "Save your backup codes safely." });
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  const handleDisable2fa = async () => {
    if (!password) {
      toast.add({ title: "Password required", description: "Enter your current password." });
      return;
    }
    setBusy("disable2fa");
    try {
      const res = await authClient.twoFactor.disable({ password });
      if (res.error) {
        toast.add({ title: "Failed", description: res.error.message || "Could not disable 2FA." });
        return;
      }
      setTwoFactorEnabled(false);
      setBackupCodes([]);
      setPassword("");
      toast.add({ title: "2FA Disabled", description: "Two-factor authentication turned off." });
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  const handleAddPasskey = async () => {
    setBusy("addPasskey");
    try {
      const res = await authClient.passkey.addPasskey({
        name: passkeyName.trim() || "KeyStack Device",
      });
      if (res?.error) {
        toast.add({
          title: "Passkey registration failed",
          description: res.error.message || "Could not add passkey.",
        });
        return;
      }
      setPasskeyName("");
      toast.add({ title: "Passkey added", description: "You can now sign in passwordlessly." });
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  const handleDeletePasskey = async (id: string) => {
    setBusy(id);
    try {
      await authClient.passkey.deletePasskey({ id });
      toast.add({ title: "Passkey removed" });
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  const handleRevokeSession = async (token: string) => {
    setBusy(token);
    try {
      await revokeSession({ token });
      toast.add({ title: "Session revoked" });
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  const handleRevokeOthers = async () => {
    setBusy("revokeOthers");
    try {
      await revokeOtherSessions();
      toast.add({ title: "Other sessions revoked" });
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="text-primary size-4" />
              <span>Two-Factor Authentication (TOTP)</span>
            </CardTitle>
            <CardDescription>
              Protect your dashboard account using an authenticator app and backup codes.
            </CardDescription>
          </div>
          <StatusBadge status={twoFactorEnabled ? "enabled" : "disabled"} />
        </CardHeader>
        <CardContent className="space-y-4">
          {!totpUri ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <Field className="max-w-xs">
                <FieldLabel htmlFor="sec-2fa-pass">Current Password</FieldLabel>
                <Input
                  id="sec-2fa-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Confirm password"
                />
              </Field>
              {twoFactorEnabled ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={busy === "disable2fa"}
                  onClick={handleDisable2fa}
                >
                  {busy === "disable2fa" && <Loader2 className="size-4 animate-spin" />}
                  <span>Disable 2FA</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={busy === "enable2fa"}
                  onClick={handleEnable2fa}
                >
                  {busy === "enable2fa" && <Loader2 className="size-4 animate-spin" />}
                  <span>Enable 2FA</span>
                </Button>
              )}
            </div>
          ) : (
            <div className="border-border bg-muted/30 flex flex-col gap-6 rounded-xl border p-5 sm:flex-row sm:items-start">
              <div className="rounded-xl bg-white p-3">
                <QRCodeSVG value={totpUri} size={144} />
              </div>
              <div className="flex-1 space-y-3">
                <p className="text-sm font-medium">
                  Scan this QR code in Google Authenticator, Authy, or 1Password, then enter the 6-digit code.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Input
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder="123456"
                    className="max-w-[160px] font-mono tracking-widest"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy === "verify2fa"}
                    onClick={handleVerifyEnable2fa}
                  >
                    Verify & Activate
                  </Button>
                </div>
                {backupCodes.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    <p className="text-muted-foreground text-xs font-medium uppercase">
                      Backup Codes (store securely)
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 font-mono text-xs sm:grid-cols-4">
                      {backupCodes.map((code) => (
                        <code
                          key={code}
                          className="border-border bg-background rounded border px-2 py-1 text-center"
                        >
                          {code}
                        </code>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Fingerprint className="text-primary size-4" />
            <span>Passkeys (WebAuthn)</span>
          </CardTitle>
          <CardDescription>
            Register hardware keys or platform biometrics (Windows Hello, Touch ID).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Field className="max-w-xs">
              <FieldLabel htmlFor="passkey-name">Passkey Label</FieldLabel>
              <Input
                id="passkey-name"
                value={passkeyName}
                onChange={(e) => setPasskeyName(e.target.value)}
                placeholder="Work Laptop"
              />
            </Field>
            <Button
              type="button"
              size="sm"
              disabled={busy === "addPasskey"}
              onClick={handleAddPasskey}
            >
              {busy === "addPasskey" && <Loader2 className="size-4 animate-spin" />}
              <span>Register Passkey</span>
            </Button>
          </div>
          {passkeys.length === 0 ? (
            <p className="text-muted-foreground text-sm">No passkeys registered yet.</p>
          ) : (
            <div className="space-y-2">
              {passkeys.map((pk) => (
                <div
                  key={pk.id}
                  className="border-border flex items-center justify-between rounded-lg border px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium">{pk.name || "Passkey"}</p>
                    <p className="text-muted-foreground text-xs">
                      {pk.deviceType} · Added {formatDateTime(pk.createdAt)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="destructive"
                    disabled={busy === pk.id}
                    onClick={() => handleDeletePasskey(pk.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Monitor className="text-primary size-4" />
              <span>Active Browser Sessions</span>
            </CardTitle>
            <CardDescription>
              Review devices signed in to your KeyStack account.
            </CardDescription>
          </div>
          {sessions.length > 1 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy === "revokeOthers"}
              onClick={handleRevokeOthers}
            >
              Revoke Others
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-2">
          {sessions.map((s) => {
            const isCurrent = s.token === currentSessionToken;
            return (
              <div
                key={s.id}
                className="border-border flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">
                      {summarizeUserAgent(s.userAgent)} · {formatSessionIp(s.ipAddress)}
                    </span>
                    {isCurrent && <StatusBadge status="active" label="Current" />}
                  </div>
                  <p className="text-muted-foreground truncate font-mono text-[11px]">
                    {s.userAgent || "Unknown user agent"}
                  </p>
                  <p className="text-muted-foreground text-[11px]">
                    Started {formatDateTime(s.createdAt)} · Expires {formatDateTime(s.expiresAt)}
                  </p>
                </div>
                {!isCurrent && (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={busy === s.token}
                    onClick={() => handleRevokeSession(s.token)}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
};
