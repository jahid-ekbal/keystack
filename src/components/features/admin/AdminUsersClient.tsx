"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, Loader2 } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/shadcnui/button";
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
import { formatDateShort } from "@/lib/utils/formatDate";
import {
  adminCreateUserSchema,
  type AdminCreateUserInput,
} from "@/lib/zodSchema";
import {
  adminCreateUserAction,
  adminResetUserPasswordAction,
  adminSetUserRoleAction,
  adminToggleUserBanAction,
} from "@/server/actions/admin";

interface AdminUserRow {
  id: string;
  uid: string;
  name: string;
  email: string;
  username: string | null;
  role: "admin" | "user";
  banned: boolean;
  appsCount: number;
  createdAt: string;
}

interface AdminUsersClientProps {
  currentAdminId: string;
  users: AdminUserRow[];
}

const ROLE_LABELS: Record<"user" | "admin", string> = {
  user: "User",
  admin: "Admin",
};

export const AdminUsersClient = ({
  currentAdminId,
  users,
}: AdminUsersClientProps) => {
  const router = useRouter();
  const [resetTarget, setResetTarget] = useState<AdminUserRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  const [banTarget, setBanTarget] = useState<AdminUserRow | null>(null);
  const [banReason, setBanReason] = useState("");
  const [banBusy, setBanBusy] = useState(false);

  const form = useForm<AdminCreateUserInput>({
    resolver: zodResolver(adminCreateUserSchema),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      password: "",
      role: "user",
    },
    mode: "all",
  });

  const handleCreate = async (values: AdminCreateUserInput) => {
    const res = await adminCreateUserAction(values);
    if (!res.ok) {
      toast.add({ title: "Create user failed", description: res.error });
      return;
    }
    form.reset();
    toast.add({ title: "User created", description: `Assigned permanent UID ${res.uid}.` });
    router.refresh();
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (newPassword.length < 8) {
      toast.add({
        title: "Invalid password",
        description: "Password must be at least 8 characters.",
      });
      return;
    }
    setResetBusy(true);
    try {
      const res = await adminResetUserPasswordAction(resetTarget.id, {
        newPassword,
      });
      toast.add({
        title: res.ok ? "Password reset" : "Reset failed",
        description: res.ok ? "All active sessions revoked." : res.error,
      });
      if (res.ok) {
        setResetTarget(null);
        setNewPassword("");
      }
    } finally {
      setResetBusy(false);
    }
  };

  const handleBanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banTarget) return;
    setBanBusy(true);
    try {
      const res = await adminToggleUserBanAction(
        banTarget.id,
        true,
        banReason.trim() || undefined,
      );
      if (!res.ok) {
        toast.add({ title: "Error", description: res.error });
        return;
      }
      toast.add({ title: "User banned", description: `${banTarget.email} has been banned.` });
      setBanTarget(null);
      setBanReason("");
      router.refresh();
    } finally {
      setBanBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create User Account</CardTitle>
          <CardDescription>
            Works even when public registration is turned off. Roles are strictly admin or user.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={form.handleSubmit(handleCreate)}
            noValidate
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
          >
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                  <Input {...field} id={field.name} placeholder="Alex Mercer" />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="username"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Username</FieldLabel>
                  <Input {...field} id={field.name} placeholder="alexmercer" />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                  <Input {...field} id={field.name} type="email" placeholder="alex@example.com" />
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
                  <Input {...field} id={field.name} type="password" placeholder="Min 8 chars" />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="role"
              control={form.control}
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>Role</FieldLabel>
                  <Select
                    items={ROLE_LABELS}
                    value={field.value}
                    onValueChange={(val) => {
                      if (val === "user" || val === "admin") field.onChange(val);
                    }}
                  >
                    <SelectTrigger id={field.name} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Button type="submit" className="w-full lg:w-auto" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
              <span>Add User</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="overflow-x-auto pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>UID</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Apps</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const isSelf = u.id === currentAdminId;
                return (
                  <TableRow key={u.id}>
                    <TableCell className="font-mono text-xs">
                      <Link
                        href={`/u/${u.uid}` as never}
                        target="_blank"
                        className="text-primary inline-flex items-center gap-1 hover:underline"
                      >
                        {u.uid}
                        <ExternalLink className="size-3" />
                      </Link>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">{u.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {u.email} {u.username ? `· @${u.username}` : ""}
                      </p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={u.role} />
                    </TableCell>
                    <TableCell className="text-xs">{u.appsCount}</TableCell>
                    <TableCell>
                      <StatusBadge status={u.banned ? "banned" : "active"} />
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {formatDateShort(u.createdAt)}
                    </TableCell>
                    <TableCell className="space-x-1 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          setResetTarget(u);
                          setNewPassword("");
                        }}
                      >
                        Reset Password
                      </Button>
                      {!isSelf && (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={async () => {
                              const nextRole = u.role === "admin" ? "user" : "admin";
                              const res = await adminSetUserRoleAction(u.id, nextRole);
                              if (!res.ok) {
                                toast.add({ title: "Error", description: res.error });
                                return;
                              }
                              router.refresh();
                            }}
                          >
                            {u.role === "admin" ? "Make User" : "Make Admin"}
                          </Button>
                          {u.banned ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={async () => {
                                const res = await adminToggleUserBanAction(u.id, false);
                                if (!res.ok) {
                                  toast.add({ title: "Error", description: res.error });
                                  return;
                                }
                                router.refresh();
                              }}
                            >
                              Unban
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="destructive"
                              size="xs"
                              onClick={() => {
                                setBanTarget(u);
                                setBanReason("");
                              }}
                            >
                              Ban
                            </Button>
                          )}
                        </>
                      )}
                      <Link
                        href={`/u/${u.uid}` as never}
                        target="_blank"
                        className={buttonVariants({ variant: "ghost", size: "xs" })}
                      >
                        Profile
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(resetTarget)} onOpenChange={(open) => !open && setResetTarget(null)}>
        <DialogContent>
          <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Reset User Password</DialogTitle>
              <DialogDescription>
                Set a new password for {resetTarget?.email}. Active sessions will be revoked immediately.
              </DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="admin-reset-pass">New Password (min 8 characters)</FieldLabel>
              <Input
                id="admin-reset-pass"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter strong password"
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

      <Dialog open={Boolean(banTarget)} onOpenChange={(open) => !open && setBanTarget(null)}>
        <DialogContent>
          <form onSubmit={handleBanSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Ban Account</DialogTitle>
              <DialogDescription>
                Revoke all active sessions and block {banTarget?.email} from signing in.
              </DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="admin-ban-reason">Ban Reason (optional)</FieldLabel>
              <Input
                id="admin-ban-reason"
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="Terms violation or abuse"
                autoFocus
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBanTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={banBusy}>
                {banBusy && <Loader2 className="size-4 animate-spin" />}
                <span>Ban Account</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
