"use client";

import { useState } from "react";
import Link from "next/link";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Binary,
  CheckCircle2,
  Flag,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  ShieldCheck,
  Webhook,
} from "lucide-react";
import { BorderBeam } from "@/components/magicui/border-beam";
import { Button, buttonVariants } from "@/components/shadcnui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcnui/card";
import { Field, FieldError, FieldLabel } from "@/components/shadcnui/field";
import { Input } from "@/components/shadcnui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shadcnui/select";
import { Switch } from "@/components/shadcnui/switch";
import { toast } from "@/components/shadcnui/toast";
import { CopyButton } from "@/components/shared/CopyButton";
import { SecretField } from "@/components/shared/SecretField";
import { createAppSchema, type CreateAppInput } from "@/lib/zodSchema";
import { createApplicationAction } from "@/server/actions/apps";

interface CreatedCredentials {
  appId: string;
  name: string;
  ownerId: string;
  secret: string;
  publicKey: string | null;
}

const RETENTION_OPTIONS: Record<string, string> = {
  "7": "7 days (Neon Saver)",
  "14": "14 days (Balanced)",
  "30": "30 days",
};

const OPTIONAL_MODULES = [
  {
    name: "ed25519Enabled" as const,
    title: "Ed25519 Asymmetric Signatures & Anti-Replay",
    description:
      "Generates an Ed25519 keypair, signs every /api/1.3 response, and enforces Timestamp + Nonce validation.",
    icon: ShieldCheck,
  },
  {
    name: "offlineLicEnabled" as const,
    title: "Offline Licensing (.lic) & Grace Period",
    description:
      "Issue signed offline license files with configurable grace windows. Auto-enables Ed25519 keypair generation.",
    icon: Lock,
  },
  {
    name: "multiDeviceEnabled" as const,
    title: "Multi-Device / Floating Seats",
    description:
      "Override single-HWID locking to allow N concurrent devices per license.",
    icon: Laptop,
  },
  {
    name: "binaryHashCheckEnabled" as const,
    title: "Binary Hash Verification (SHA-256)",
    description:
      "Reject client logins from modified or tampered binaries whose SHA-256 digest is not allowlisted.",
    icon: Binary,
  },
  {
    name: "featureFlagsEnabled" as const,
    title: "Remote Feature Flags & Kill-Switch",
    description:
      "Toggle client features or instantly kill-switch builds via /api/1.3/flags.",
    icon: Flag,
  },
  {
    name: "outboundWebhooksEnabled" as const,
    title: "Outbound Event Webhooks",
    description:
      "Send HMAC-SHA256 signed event webhooks (license.activated, hwid.mismatch, user.banned) with automatic retries.",
    icon: Webhook,
  },
];

export const CreateAppWizard = ({ baseUrl }: { baseUrl: string }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [created, setCreated] = useState<CreatedCredentials | null>(null);

  const form = useForm<CreateAppInput>({
    resolver: zodResolver(createAppSchema),
    defaultValues: {
      name: "",
      version: "1.0.0",
      hwidLockEnabled: true,
      hwidResetCooldownHours: 24,
      maxSeatsDefault: 1,
      sessionDurationMinutes: 60,
      logRetentionDays: 14,
      ed25519Enabled: false,
      antiReplayWindowSec: 60,
      offlineLicEnabled: false,
      offlineGraceHours: 48,
      multiDeviceEnabled: false,
      binaryHashCheckEnabled: false,
      featureFlagsEnabled: false,
      outboundWebhooksEnabled: false,
    },
    mode: "all",
  });

  const watchOffline = useWatch({
    control: form.control,
    name: "offlineLicEnabled",
  });
  const watchMulti = useWatch({
    control: form.control,
    name: "multiDeviceEnabled",
  });

  const onSubmit = async (values: CreateAppInput) => {
    const res = await createApplicationAction(values);
    if (!res.ok) {
      toast.add({ title: "Creation failed", description: res.error });
      return;
    }
    setCreated({
      appId: res.appId,
      ...res.credentials,
    });
    toast.add({
      title: "Application created",
      description: `${res.credentials.name} is ready on /api/1.3.`,
    });
  };

  const onInvalid = () => {
    toast.add({
      title: "Check settings",
      description: "Please fix highlighted validation errors before creating the app.",
    });
  };

  if (created) {
    const apiEndpoint = `${baseUrl.replace(/\/$/, "")}/api/1.3`;
    return (
      <Card className="border-border relative w-full max-w-3xl overflow-hidden">
        <BorderBeam size={100} duration={8} />
        <CardHeader>
          <div className="mb-2 flex items-center gap-2 text-emerald-500">
            <CheckCircle2 className="size-5" />
            <span className="text-sm font-medium">Application Ready</span>
          </div>
          <CardTitle className="font-heading text-2xl">{created.name}</CardTitle>
          <CardDescription>
            Save these credentials to configure your client SDK. Your Secret Key is encrypted at rest using AES-256-GCM.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wider">Application Name</span>
            <div className="border-border bg-muted/40 flex items-center justify-between rounded-lg border px-3 py-2">
              <code className="font-mono text-sm">{created.name}</code>
              <CopyButton value={created.name} label="App Name" />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wider">Owner ID (Permanent UID)</span>
            <div className="border-border bg-muted/40 flex items-center justify-between rounded-lg border px-3 py-2">
              <code className="font-mono text-sm">{created.ownerId}</code>
              <CopyButton value={created.ownerId} label="Owner ID" />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wider">Secret Key</span>
            <SecretField value={created.secret} label="Secret Key" />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wider">Versioned API Endpoint</span>
            <div className="border-border bg-muted/40 flex items-center justify-between rounded-lg border px-3 py-2">
              <code className="font-mono text-sm">{apiEndpoint}</code>
              <CopyButton value={apiEndpoint} label="API Endpoint" />
            </div>
          </div>

          {created.publicKey && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider">
                  Ed25519 Public Key
                </span>
                <CopyButton value={created.publicKey} label="Public Key" size="xs" variant="ghost" />
              </div>
              <pre className="border-border bg-muted/40 overflow-x-auto rounded-lg border p-3 font-mono text-[11px]">
                {created.publicKey}
              </pre>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-3">
            <Link
              href={`/apps/${created.appId}` as never}
              className={buttonVariants({ variant: "default", size: "sm" })}
            >
              Open Application
            </Link>
            <Link
              href={`/apps/${created.appId}/sdk` as never}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Get SDK Snippets
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit, onInvalid)}
      noValidate
      className="w-full space-y-6"
    >
      <div className="flex items-center gap-3 text-xs font-medium">
        <div
          className={`flex items-center gap-2 rounded-full border px-3 py-1 ${
            step === 1
              ? "border-primary bg-primary/15 text-primary"
              : "border-border text-muted-foreground"
          }`}
        >
          <span>1. Core Settings</span>
        </div>
        <div className="bg-border h-px w-8" />
        <div
          className={`flex items-center gap-2 rounded-full border px-3 py-1 ${
            step === 2
              ? "border-primary bg-primary/15 text-primary"
              : "border-border text-muted-foreground"
          }`}
        >
          <span>2. Optional Modules</span>
        </div>
      </div>

      {step === 1 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <KeyRound className="text-primary size-5" />
              <span>Core Application Details</span>
            </CardTitle>
            <CardDescription>
              KeyStack will automatically generate your Owner ID, 64-character Secret Key, and a Default subscription tier.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Controller
                name="name"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Application Name</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      placeholder="MyDesktopApp"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="version"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Initial Version</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      placeholder="1.0.0"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Controller
                name="sessionDurationMinutes"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Session TTL (mins)</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      type="number"
                      min={5}
                      max={43200}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="hwidResetCooldownHours"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>HWID Cooldown (hrs)</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      type="number"
                      min={0}
                      max={720}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="logRetentionDays"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>Log Retention (days)</FieldLabel>
                    <Select
                      items={RETENTION_OPTIONS}
                      value={String(field.value)}
                      onValueChange={(val) => {
                        if (val === "7" || val === "14" || val === "30") {
                          field.onChange(Number(val));
                        }
                      }}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7">7 days (Neon Saver)</SelectItem>
                        <SelectItem value="14">14 days (Balanced)</SelectItem>
                        <SelectItem value="30">30 days</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>

            <Controller
              name="hwidLockEnabled"
              control={form.control}
              render={({ field }) => (
                <div className="border-border flex items-center justify-between rounded-lg border p-4">
                  <div>
                    <p className="text-sm font-medium">HWID Locking</p>
                    <p className="text-muted-foreground text-xs">
                      Bind each account or license to the user device hardware ID.
                    </p>
                  </div>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </div>
              )}
            />

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                onClick={async () => {
                  const ok = await form.trigger([
                    "name",
                    "version",
                    "sessionDurationMinutes",
                    "hwidResetCooldownHours",
                    "logRetentionDays",
                  ]);
                  if (ok) setStep(2);
                }}
              >
                <span>Next: Optional Modules</span>
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Optional Per-App Modules</CardTitle>
            <CardDescription>
              Enable only the advanced capabilities this application needs. You can toggle them anytime in App Settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {OPTIONAL_MODULES.map((mod) => (
                <Controller
                  key={mod.name}
                  name={mod.name}
                  control={form.control}
                  render={({ field }) => (
                    <div className="border-border bg-muted/20 flex items-start justify-between gap-3 rounded-xl border p-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <mod.icon className="text-primary size-4 shrink-0" />
                          <span className="text-sm font-medium leading-tight">
                            {mod.title}
                          </span>
                        </div>
                        <p className="text-muted-foreground text-xs leading-relaxed">
                          {mod.description}
                        </p>
                      </div>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </div>
                  )}
                />
              ))}
            </div>

            {watchOffline && (
              <div className="border-border rounded-lg border p-4">
                <Controller
                  name="offlineGraceHours"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field className="max-w-xs" data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>
                        Offline Grace Period (hours)
                      </FieldLabel>
                      <Input
                        {...field}
                        id={field.name}
                        type="number"
                        min={1}
                        max={720}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>
            )}

            {watchMulti && (
              <div className="border-border rounded-lg border p-4">
                <Controller
                  name="maxSeatsDefault"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field className="max-w-xs" data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>
                        Default Seats per License
                      </FieldLabel>
                      <Input
                        {...field}
                        id={field.name}
                        type="number"
                        min={1}
                        max={1000}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-3">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="size-4" />
                <span>Back</span>
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && (
                  <Loader2 className="size-4 animate-spin" />
                )}
                <span>Create Application</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </form>
  );
};
