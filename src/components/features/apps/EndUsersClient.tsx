"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, RefreshCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/shadcnui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcnui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/shadcnui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/shadcnui/field";
import { Input } from "@/components/shadcnui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shadcnui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcnui/table";
import { toast } from "@/components/shadcnui/toast";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatRelative } from "@/lib/utils/formatDate";
import { createEndUserSchema, type CreateEndUserInput } from "@/lib/zodSchema";
import {
  createEndUserAction,
  deleteEndUserAction,
  extendActiveSubscriptionsAction,
  resetEndUserHwidAction,
  resetEndUserPasswordAction,
  toggleEndUserBanAction,
  toggleEndUserPauseAction,
} from "@/server/actions/licensing";

interface EndUserRow {
  id: string;
  username: string;
  hwid: string | null;
  ip: string | null;
  banned: boolean;
  paused: boolean;
  subscriptions: string[];
  devicesCount: number;
  lastLoginAt: string | null;
}

interface EndUsersClientProps {
  appId: string;
  subscriptions: Array<{ id: string; name: string }>;
  users: EndUserRow[];
}

const DURATION_UNITS: Record<CreateEndUserInput["durationUnit"], string> = {
  seconds: "Seconds",
  minutes: "Minutes",
  hours: "Hours",
  days: "Days",
  weeks: "Weeks",
  months: "Months",
  years: "Years",
  lifetime: "Lifetime",
};

export const EndUsersClient = ({
  appId,
  subscriptions,
  users,
}: EndUsersClientProps) => {
  const router = useRouter();
  const [extendDays, setExtendDays] = useState(7);
  const [resetTarget, setResetTarget] = useState<EndUserRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  const subLabels = Object.fromEntries(subscriptions.map((s) => [s.id, s.name]));

  const form = useForm<CreateEndUserInput>({
    resolver: zodResolver(createEndUserSchema),
    defaultValues: {
      username: "",
      password: "",
      subscriptionId: subscriptions[0]?.id ?? "",
      durationValue: 30,
      durationUnit: "days",
    },
    mode: "all",
  });

  const handleCreate = async (values: CreateEndUserInput) => {
    const res = await createEndUserAction(appId, values);
    if (!res.ok) {
      toast.add({ title: "Error", description: res.error });
      return;
    }
    form.reset();
    toast.add({ title: "End-user created" });
    router.refresh();
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (newPassword.length < 6) {
      toast.add({
        title: "Invalid password",
        description: "Password must be at least 6 characters.",
      });
      return;
    }
    setResetBusy(true);
    try {
      const res = await resetEndUserPasswordAction(appId, resetTarget.id, newPassword);
      toast.add({
        title: res.ok ? "Password updated" : "Error",
        description: res.ok ? "Re-hashed with Argon2id." : res.error,
      });
      if (res.ok) {
        setResetTarget(null);
        setNewPassword("");
      }
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Create End-User</CardTitle>
            <CardDescription>Passwords are hashed with Argon2id.</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              value={extendDays}
              onChange={(e) => setExtendDays(Number(e.target.value))}
              className="h-9 w-20 text-xs"
            />
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                const res = await extendActiveSubscriptionsAction(appId, extendDays, "days");
                if (res.ok) {
                  toast.add({
                    title: "Compensated",
                    description: `Extended ${res.updated} active subscriptions by ${extendDays} days.`,
                  });
                  router.refresh();
                }
              }}
            >
              Extend All (days)
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={form.handleSubmit(handleCreate)}
            noValidate
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
          >
            <Controller
              name="username"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Username</FieldLabel>
                  <Input {...field} id={field.name} placeholder="alice" />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="password"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                  <Input {...field} id={field.name} type="password" placeholder="Min 6 chars" />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="subscriptionId"
              control={form.control}
              render={({ field }) => (
                <Field>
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
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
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
                    items={DURATION_UNITS}
                    value={field.value}
                    onValueChange={(val) => {
                      if (val) field.onChange(val as CreateEndUserInput["durationUnit"]);
                    }}
                  >
                    <SelectTrigger id={field.name} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(DURATION_UNITS).map(([val, label]) => (
                        <SelectItem key={val} value={val}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Button type="submit" className="w-full lg:w-auto" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
              <span>Create User</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="overflow-x-auto pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Subscriptions</TableHead>
                <TableHead>HWID / Devices</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Login</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground py-8 text-center text-sm">
                    No end-users yet.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-mono text-xs font-medium">{u.username}</TableCell>
                    <TableCell className="text-xs">{u.subscriptions.join(", ") || "None"}</TableCell>
                    <TableCell className="font-mono text-[11px]">
                      {u.hwid ? u.hwid.slice(0, 14) : "Unbound"}
                      {u.devicesCount > 0 ? ` (${u.devicesCount} seats)` : ""}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={u.banned ? "banned" : u.paused ? "paused" : "active"} />
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {formatRelative(u.lastLoginAt)}
                    </TableCell>
                    <TableCell className="space-x-1 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={async () => {
                          await resetEndUserHwidAction(appId, u.id);
                          toast.add({ title: "HWID reset" });
                          router.refresh();
                        }}
                      >
                        <RefreshCcw className="size-3" />
                        <span>Reset HWID</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          setResetTarget(u);
                          setNewPassword("");
                        }}
                      >
                        Reset Pass
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={async () => {
                          await toggleEndUserPauseAction(appId, u.id, !u.paused);
                          router.refresh();
                        }}
                      >
                        {u.paused ? "Resume" : "Pause"}
                      </Button>
                      <Button
                        type="button"
                        variant={u.banned ? "outline" : "destructive"}
                        size="xs"
                        onClick={async () => {
                          await toggleEndUserBanAction(appId, u.id, !u.banned);
                          router.refresh();
                        }}
                      >
                        {u.banned ? "Unban" : "Ban"}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon-xs"
                        onClick={async () => {
                          await deleteEndUserAction(appId, u.id);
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

      <Dialog open={Boolean(resetTarget)} onOpenChange={(open) => !open && setResetTarget(null)}>
        <DialogContent>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Reset End-User Password</DialogTitle>
              <DialogDescription>
                Set a new Argon2id password for {resetTarget?.username}.
              </DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="enduser-reset-pass">New Password (min 6 characters)</FieldLabel>
              <Input
                id="enduser-reset-pass"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                autoFocus
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setResetTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={resetBusy}>
                {resetBusy && <Loader2 className="size-4 animate-spin" />}
                <span>Update Password</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
