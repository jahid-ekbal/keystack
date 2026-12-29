"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Download, FileKey, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/shadcnui/table";
import { toast } from "@/components/shadcnui/toast";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { CopyButton } from "@/components/shared/CopyButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { toCsv, triggerTextDownload } from "@/lib/utils/csv";
import { formatLicenseDuration, type DurationUnitType } from "@/lib/utils/duration";
import { formatDateTime } from "@/lib/utils/formatDate";
import {
  generateLicensesSchema,
  type GenerateLicensesInput,
} from "@/lib/zodSchema";
import {
  deleteLicenseAction,
  exportOfflineLicenseAction,
  generateLicensesAction,
  purgeUnusedLicensesAction,
  updateLicenseStatusAction,
} from "@/server/actions/licensing";

interface LicensesClientProps {
  appId: string;
  multiDeviceEnabled: boolean;
  offlineLicEnabled: boolean;
  subscriptions: Array<{ id: string; name: string; level: number }>;
  licenses: Array<{
    id: string;
    key: string;
    durationValue: number;
    durationUnit: string;
    maxSeats: number;
    status: string;
    isTrial: boolean;
    note: string | null;
    subscriptionName: string;
    usedByUsername: string | null;
    expiresAt: string | null;
    createdAt: string;
  }>;
}

const CHARSET_LABELS: Record<GenerateLicensesInput["charset"], string> = {
  alnum: "Alphanumeric",
  alpha: "Letters",
  numeric: "Numbers",
  hex: "Hexadecimal",
};

const CASING_LABELS: Record<GenerateLicensesInput["casing"], string> = {
  upper: "Uppercase",
  lower: "Lowercase",
  mixed: "Mixed Case",
};

const DURATION_UNIT_LABELS: Record<GenerateLicensesInput["durationUnit"], string> = {
  seconds: "Seconds",
  minutes: "Minutes",
  hours: "Hours",
  days: "Days",
  weeks: "Weeks",
  months: "Months",
  years: "Years",
  lifetime: "Lifetime",
};

export const LicensesClient = ({
  appId,
  multiDeviceEnabled,
  offlineLicEnabled,
  subscriptions,
  licenses,
}: LicensesClientProps) => {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  const subLabels = Object.fromEntries(
    subscriptions.map((s) => [s.id, `${s.name} (L${s.level})`]),
  );

  const form = useForm<GenerateLicensesInput>({
    resolver: zodResolver(generateLicensesSchema),
    defaultValues: {
      subscriptionId: subscriptions[0]?.id ?? "",
      count: 10,
      mask: "KSTK-****-****-****",
      charset: "alnum",
      casing: "upper",
      durationValue: 30,
      durationUnit: "days",
      maxSeats: 1,
      note: "",
      isTrial: false,
    },
    mode: "all",
  });

  const handleGenerate = async (values: GenerateLicensesInput) => {
    const res = await generateLicensesAction(appId, values);
    if (!res.ok) {
      toast.add({ title: "Generation failed", description: res.error });
      return;
    }
    toast.add({
      title: "Licenses created",
      description: `Generated ${res.keys.length} license keys.`,
    });
    router.refresh();
  };

  const handleExportCsv = () => {
    const csv = toCsv(
      ["Key", "Subscription", "Status", "Duration", "Seats", "Trial", "Used By", "Expires"],
      licenses.map((l) => [
        l.key,
        l.subscriptionName,
        l.status,
        formatLicenseDuration(l.durationValue, l.durationUnit as DurationUnitType),
        l.maxSeats,
        l.isTrial ? "Yes" : "No",
        l.usedByUsername ?? "",
        l.expiresAt ? formatDateTime(l.expiresAt) : "",
      ]),
    );
    triggerTextDownload("keystack-licenses.csv", csv, "text/csv;charset=utf-8");
  };

  const handleExportTxt = () => {
    const unused = licenses.filter((l) => l.status === "unused").map((l) => l.key);
    const list = unused.length > 0 ? unused : licenses.map((l) => l.key);
    triggerTextDownload("keystack-licenses.txt", list.join("\n"));
  };

  const handleOfflineExport = async (licenseId: string) => {
    setBusyId(licenseId);
    try {
      const res = await exportOfflineLicenseAction(appId, licenseId);
      if (!res.ok) {
        toast.add({ title: "Offline .lic failed", description: res.error });
        return;
      }
      triggerTextDownload(res.filename, res.content, "application/json;charset=utf-8");
      toast.add({ title: "Exported", description: `Downloaded ${res.filename}.` });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bulk Generate Licenses</CardTitle>
          <CardDescription>
            Wildcards: <code className="font-mono">*</code> charset,{" "}
            <code className="font-mono">#</code> digit,{" "}
            <code className="font-mono">@</code> letter. Example:{" "}
            <code className="font-mono">KSTK-****-****-****</code>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(handleGenerate)} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Controller
                name="subscriptionId"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Subscription</FieldLabel>
                    <Select
                      items={subLabels}
                      value={field.value}
                      onValueChange={(val) => {
                        if (val) field.onChange(val);
                      }}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <SelectValue placeholder="Select tier" />
                      </SelectTrigger>
                      <SelectContent>
                        {subscriptions.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name} (L{s.level})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="mask"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Mask</FieldLabel>
                    <Input {...field} id={field.name} className="font-mono" />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="count"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>Amount (max 500)</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      type="number"
                      min={1}
                      max={500}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </Field>
                )}
              />
              <Controller
                name="charset"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>Charset</FieldLabel>
                    <Select
                      items={CHARSET_LABELS}
                      value={field.value}
                      onValueChange={(val) => {
                        if (val) field.onChange(val as GenerateLicensesInput["charset"]);
                      }}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(CHARSET_LABELS).map(([val, label]) => (
                          <SelectItem key={val} value={val}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                name="casing"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>Casing</FieldLabel>
                    <Select
                      items={CASING_LABELS}
                      value={field.value}
                      onValueChange={(val) => {
                        if (val) field.onChange(val as GenerateLicensesInput["casing"]);
                      }}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(CASING_LABELS).map(([val, label]) => (
                          <SelectItem key={val} value={val}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Controller
                name="durationValue"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>Duration</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      type="number"
                      min={1}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </Field>
                )}
              />
              <Controller
                name="durationUnit"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>Unit</FieldLabel>
                    <Select
                      items={DURATION_UNIT_LABELS}
                      value={field.value}
                      onValueChange={(val) => {
                        if (val) field.onChange(val as GenerateLicensesInput["durationUnit"]);
                      }}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(DURATION_UNIT_LABELS).map(([val, label]) => (
                          <SelectItem key={val} value={val}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              {multiDeviceEnabled && (
                <Controller
                  name="maxSeats"
                  control={form.control}
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>Seats</FieldLabel>
                      <Input
                        {...field}
                        id={field.name}
                        type="number"
                        min={1}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </Field>
                  )}
                />
              )}
              <Controller
                name="note"
                control={form.control}
                render={({ field }) => (
                  <Field className={multiDeviceEnabled ? "" : "lg:col-span-2"}>
                    <FieldLabel htmlFor={field.name}>Note</FieldLabel>
                    <Input {...field} id={field.name} placeholder="Optional batch note" />
                  </Field>
                )}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <Controller
                name="isTrial"
                control={form.control}
                render={({ field }) => (
                  <div className="flex items-center gap-2">
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                    <span className="text-sm">HWID-locked free trial key</span>
                  </div>
                )}
              />
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
                <span>Generate Keys</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">License Keys ({licenses.length})</CardTitle>
            <CardDescription>Manage statuses, export batches, or download signed .lic files.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="size-3.5" />
              <span>CSV</span>
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleExportTxt}>
              <Download className="size-3.5" />
              <span>TXT</span>
            </Button>
            <ConfirmDialog
              trigger={
                <Button type="button" variant="destructive" size="sm">
                  <Trash2 className="size-3.5" />
                  <span>Purge Unused</span>
                </Button>
              }
              title="Purge unused licenses?"
              description="All unused license keys for this application will be permanently deleted."
              confirmLabel="Purge Unused"
              destructive
              onConfirm={async () => {
                const res = await purgeUnusedLicensesAction(appId);
                if (res.ok) {
                  toast.add({
                    title: "Purged",
                    description: `Deleted ${res.deleted} unused keys.`,
                  });
                  router.refresh();
                }
              }}
            />
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Key</TableHead>
                <TableHead>Subscription</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Used By</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {licenses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground py-8 text-center text-sm">
                    No license keys generated yet.
                  </TableCell>
                </TableRow>
              ) : (
                licenses.map((lic) => (
                  <TableRow key={lic.id}>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <code className="font-mono text-xs">{lic.key}</code>
                        <CopyButton value={lic.key} label="Key" />
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      {lic.subscriptionName}
                      {lic.isTrial && (
                        <span className="text-primary ml-1.5 text-[11px]">(trial)</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {formatLicenseDuration(
                        lic.durationValue,
                        lic.durationUnit as DurationUnitType,
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={lic.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {lic.usedByUsername || "—"}
                    </TableCell>
                    <TableCell className="space-x-1 text-right">
                      {offlineLicEnabled && (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={busyId === lic.id}
                          onClick={() => handleOfflineExport(lic.id)}
                        >
                          <FileKey className="size-3" />
                          <span>.lic</span>
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={async () => {
                          await updateLicenseStatusAction(
                            appId,
                            lic.id,
                            lic.status === "paused" ? "unused" : "paused",
                          );
                          router.refresh();
                        }}
                      >
                        {lic.status === "paused" ? "Resume" : "Pause"}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon-xs"
                        aria-label="Delete license"
                        onClick={async () => {
                          await deleteLicenseAction(appId, lic.id);
                          router.refresh();
                        }}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
