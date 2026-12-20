"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { Field, FieldLabel } from "@/components/shadcnui/field";
import { Switch } from "@/components/shadcnui/switch";
import { toast } from "@/components/shadcnui/toast";
import {
  instanceSettingsSchema,
  type InstanceSettingsInput,
} from "@/lib/zodSchema";
import { updateInstanceSettingsAction } from "@/server/actions/admin";

export const InstanceSettingsClient = ({
  initialValues,
}: {
  initialValues: InstanceSettingsInput;
}) => {
  const router = useRouter();
  const form = useForm<InstanceSettingsInput>({
    resolver: zodResolver(instanceSettingsSchema),
    defaultValues: initialValues,
    mode: "all",
  });

  const onSubmit = async (values: InstanceSettingsInput) => {
    const res = await updateInstanceSettingsAction(values);
    if (!res.ok) {
      toast.add({ title: "Save failed", description: res.error });
      return;
    }
    toast.add({ title: "Instance settings updated" });
    router.refresh();
  };

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="text-base">Self-Host Configuration</CardTitle>
        <CardDescription>
          Control public sign-ups and default log retention for Neon PostgreSQL Free Tier optimization.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
          <Controller
            name="publicRegistrationEnabled"
            control={form.control}
            render={({ field }) => (
              <div className="border-border flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="text-sm font-medium">Public Registration</p>
                  <p className="text-muted-foreground text-xs">
                    When disabled, only administrators can create new accounts.
                  </p>
                </div>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </div>
            )}
          />

          <Controller
            name="defaultLogRetentionDays"
            control={form.control}
            render={({ field }) => (
              <Field className="max-w-xs">
                <FieldLabel htmlFor={field.name}>Default Log Retention (days)</FieldLabel>
                <select
                  id={field.name}
                  value={field.value}
                  onChange={(e) => field.onChange(Number(e.target.value))}
                  className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm"
                >
                  <option value={7}>7 days (Minimal Storage)</option>
                  <option value={14}>14 days (Recommended)</option>
                  <option value={30}>30 days</option>
                </select>
              </Field>
            )}
          />

          <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
            <span>Save Settings</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
