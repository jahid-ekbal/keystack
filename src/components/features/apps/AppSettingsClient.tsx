"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, RefreshCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcnui/card";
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
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { SecretField } from "@/components/shared/SecretField";
import {
  updateAppSettingsSchema,
  type UpdateAppSettingsInput,
} from "@/lib/zodSchema";
import {
  deleteApplicationAction,
  rotateAppSecretAction,
  updateApplicationSettingsAction,
} from "@/server/actions/apps";

interface AppSettingsClientProps {
  appId: string;
  initialSecret: string;
  initialValues: UpdateAppSettingsInput;
}

const RETENTION_OPTIONS: Record<string, string> = {
  "7": "7 days",
  "14": "14 days",
  "30": "30 days",
};

export const AppSettingsClient = ({
  appId,
  initialSecret,
  initialValues,
}: AppSettingsClientProps) => {
  const router = useRouter();
  const [secret, setSecret] = useState(initialSecret);
  const [rotating, setRotating] = useState(false);

  const form = useForm<UpdateAppSettingsInput>({
    resolver: zodResolver(updateAppSettingsSchema),
    defaultValues: initialValues,
    mode: "all",
  });

  const watchOfflineLic = useWatch({
    control: form.control,
    name: "offlineLicEnabled",
  });

  const onSubmit = async (values: UpdateAppSettingsInput) => {
    const res = await updateApplicationSettingsAction(appId, values);
    if (!res.ok) {
      toast.add({ title: "Save failed", description: res.error });
      return;
    }
    toast.add({ title: "Settings updated" });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">General & Version Control</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Controller
                name="name"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Application Name</FieldLabel>
                    <Input {...field} id={field.name} />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="version"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Current Version</FieldLabel>
                    <Input {...field} id={field.name} />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Controller
                name="autoUpdateUrl"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Auto-Update Download URL</FieldLabel>
                    <Input {...field} id={field.name} placeholder="https://..." />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="pauseMessage"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>Maintenance Pause Message</FieldLabel>
                    <Input {...field} id={field.name} placeholder="Under maintenance..." />
                  </Field>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Controller
                name="sessionDurationMinutes"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Session TTL (min)</FieldLabel>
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
                name="antiReplayWindowSec"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Anti-Replay (sec)</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      type="number"
                      min={10}
                      max={300}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="offlineGraceHours"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Offline Grace (hr)</FieldLabel>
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
              <Controller
                name="maxSeatsDefault"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Default Seats</FieldLabel>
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
              <Controller
                name="logRetentionDays"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>Log Retention</FieldLabel>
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
                        <SelectItem value="7">7 days</SelectItem>
                        <SelectItem value="14">14 days</SelectItem>
                        <SelectItem value="30">30 days</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Feature Modules</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(
              [
                ["hwidLockEnabled", "HWID Locking"],
                ["ed25519Enabled", "Ed25519 Signatures & Anti-Replay"],
                ["offlineLicEnabled", "Offline Licensing (.lic)"],
                ["multiDeviceEnabled", "Multi-Device Floating Seats"],
                ["binaryHashCheckEnabled", "SHA-256 Binary Hash Verification"],
                ["featureFlagsEnabled", "Remote Feature Flags & Kill-Switch"],
                ["outboundWebhooksEnabled", "Outbound Event Webhooks"],
                ["paused", "Pause Application"],
              ] as const
            ).map(([name, label]) => {
              const lockedEd25519 = name === "ed25519Enabled" && watchOfflineLic;
              return (
                <Controller
                  key={name}
                  name={name}
                  control={form.control}
                  render={({ field }) => (
                    <div className="border-border flex items-center justify-between gap-2 rounded-lg border px-4 py-3">
                      <div className="min-w-0">
                        <span className="text-sm">{label}</span>
                        {lockedEd25519 && (
                          <p className="text-muted-foreground text-[11px]">
                            Required by Offline Licensing (.lic)
                          </p>
                        )}
                      </div>
                      <Switch
                        checked={lockedEd25519 ? true : field.value}
                        disabled={lockedEd25519}
                        onCheckedChange={field.onChange}
                      />
                    </div>
                  )}
                />
              );
            })}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
            <span>Save Settings</span>
          </Button>
        </div>
      </form>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Rotate Application Secret</CardTitle>
            <CardDescription>
              Rotating immediately invalidates the old secret for all /api/1.3 clients.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={rotating}
            onClick={async () => {
              setRotating(true);
              try {
                const res = await rotateAppSecretAction(appId);
                if (res.ok) {
                  setSecret(res.secret);
                  toast.add({ title: "Secret rotated", description: "Update your client SDK configs." });
                  router.refresh();
                }
              } finally {
                setRotating(false);
              }
            }}
          >
            {rotating ? <Loader2 className="size-4 animate-spin" /> : <RefreshCcw className="size-4" />}
            <span>Rotate Secret</span>
          </Button>
        </CardHeader>
        <CardContent>
          <SecretField value={secret} label="Secret Key" />
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-destructive text-base">Danger Zone</CardTitle>
            <CardDescription>
              Permanently delete this application, all licenses, users, sessions, and logs.
            </CardDescription>
          </div>
          <ConfirmDialog
            trigger={
              <Button type="button" variant="destructive" size="sm">
                <Trash2 className="size-4" />
                <span>Delete Application</span>
              </Button>
            }
            title="Delete application permanently?"
            description="This cannot be undone. Every license, end-user, session, variable, and webhook for this app will be deleted."
            confirmLabel="Delete Forever"
            destructive
            onConfirm={async () => {
              const res = await deleteApplicationAction(appId);
              if (res.ok) {
                toast.add({ title: "Application deleted" });
                router.push("/apps");
                router.refresh();
              }
            }}
          />
        </CardHeader>
      </Card>
    </div>
  );
};
