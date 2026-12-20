"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, Loader2 } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/shadcnui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { Field, FieldError, FieldLabel } from "@/components/shadcnui/field";
import { Input } from "@/components/shadcnui/input";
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

interface AdminUsersClientProps {
  currentAdminId: string;
  users: Array<{
    id: string;
    uid: string;
    name: string;
    email: string;
    username: string | null;
    role: "admin" | "user";
    banned: boolean;
    appsCount: number;
    createdAt: string;
  }>;
}

export const AdminUsersClient = ({
  currentAdminId,
  users,
}: AdminUsersClientProps) => {
  const router = useRouter();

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
          <form onSubmit={form.handleSubmit(handleCreate)} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                  <Input {...field} id={field.name} />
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
                  <Input {...field} id={field.name} />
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
                  <Input {...field} id={field.name} type="email" />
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
                  <Input {...field} id={field.name} type="password" />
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
                  <select
                    id={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm"
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                </Field>
              )}
            />
            <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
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
                        onClick={async () => {
                          const next = window.prompt(`New password for ${u.email} (min 8 chars):`);
                          if (!next) return;
                          const res = await adminResetUserPasswordAction(u.id, { newPassword: next });
                          toast.add({
                            title: res.ok ? "Password reset" : "Reset failed",
                            description: res.ok ? "All active sessions revoked." : res.error,
                          });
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
                          <Button
                            type="button"
                            variant={u.banned ? "outline" : "destructive"}
                            size="xs"
                            onClick={async () => {
                              const reason = !u.banned
                                ? window.prompt("Ban reason (optional):") ?? undefined
                                : undefined;
                              const res = await adminToggleUserBanAction(u.id, !u.banned, reason);
                              if (!res.ok) {
                                toast.add({ title: "Error", description: res.error });
                                return;
                              }
                              router.refresh();
                            }}
                          >
                            {u.banned ? "Unban" : "Ban"}
                          </Button>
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
    </div>
  );
};
