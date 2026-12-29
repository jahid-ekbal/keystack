"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFilePicker } from "use-file-picker";
import { Loader2, Trash2, Upload } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/shadcnui/avatar";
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
import { toast } from "@/components/shadcnui/toast";
import { QrProfileCard } from "@/components/shared/QrProfileCard";
import { changePassword } from "@/lib/auth/auth-client";
import { getInitials } from "@/lib/utils";
import { formatDateShort } from "@/lib/utils/formatDate";
import {
  changePasswordSchema,
  profileUpdateSchema,
  type ChangePasswordInput,
  type ProfileUpdateInput,
} from "@/lib/zodSchema";
import { updateProfileAction } from "@/server/actions/profile";

interface ProfileClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    username: string;
    uid: string;
    image: string | null;
    createdAt: string;
  };
  profileUrl: string;
  storageConfigured: boolean;
}

export const ProfileClient = ({
  user,
  profileUrl,
  storageConfigured,
}: ProfileClientProps) => {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.image);
  const [uploading, setUploading] = useState(false);

  const { openFilePicker } = useFilePicker({
    readAs: "DataURL",
    accept: "image/*",
    multiple: false,
    onFilesSuccessfullySelected: async ({ plainFiles }) => {
      const file = plainFiles?.[0];
      if (!file) return;
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/storage/avatar", {
          method: "POST",
          body: formData,
        });
        const data = (await res.json()) as {
          ok?: boolean;
          imageUrl?: string;
          error?: string;
        };
        if (!res.ok || !data.imageUrl) {
          toast.add({
            title: "Upload failed",
            description: data.error || "Could not upload avatar.",
          });
          return;
        }
        setAvatarUrl(data.imageUrl);
        toast.add({
          title: "Avatar updated",
          description: "Stored securely in Backblaze B2.",
        });
        router.refresh();
      } finally {
        setUploading(false);
      }
    },
  });

  const handleRemoveAvatar = async () => {
    setUploading(true);
    try {
      const res = await fetch("/api/storage/avatar", { method: "DELETE" });
      if (res.ok) {
        setAvatarUrl(null);
        toast.add({ title: "Avatar removed", description: "Profile picture cleared." });
        router.refresh();
      }
    } finally {
      setUploading(false);
    }
  };

  const profileForm = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      name: user.name,
      username: user.username,
    },
    mode: "all",
  });

  const passwordForm = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "all",
  });

  const handleUpdateProfile = async (values: ProfileUpdateInput) => {
    const res = await updateProfileAction(values);
    if (!res.ok) {
      toast.add({ title: "Update failed", description: res.error });
      return;
    }
    toast.add({
      title: "Profile saved",
      description: "Your name and username have been updated.",
    });
    router.refresh();
  };

  const handleChangePassword = async (values: ChangePasswordInput) => {
    const res = await changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
      revokeOtherSessions: false,
    });
    if (res.error) {
      toast.add({
        title: "Password change failed",
        description: res.error.message || "Current password is incorrect.",
      });
      return;
    }
    passwordForm.reset();
    toast.add({
      title: "Password updated",
      description: "Your password has been changed using Argon2id.",
    });
  };

  return (
    <div className="grid w-full grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Profile Picture</CardTitle>
            <CardDescription>
              Images are resized to 256x256 WebP with Sharp and stored privately in Backblaze B2.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-col items-start gap-5 sm:flex-row sm:items-center">
            <Avatar className="size-20 shrink-0">
              {avatarUrl && <AvatarImage src={avatarUrl} alt={user.name} />}
              <AvatarFallback className="bg-primary/15 text-primary text-2xl font-semibold">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={uploading || !storageConfigured}
                  onClick={openFilePicker}
                >
                  {uploading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Upload className="size-4" />
                  )}
                  <span>Choose Image</span>
                </Button>
                {avatarUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={uploading}
                    onClick={handleRemoveAvatar}
                  >
                    <Trash2 className="size-4" />
                    <span>Remove</span>
                  </Button>
                )}
              </div>
              {!storageConfigured && (
                <p className="text-muted-foreground text-xs">
                  Add S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY to .env to enable uploads.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Account Details</CardTitle>
            <CardDescription>
              You can update your name and username anytime. Your numeric UID ({user.uid}) is permanent and never changes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={profileForm.handleSubmit(handleUpdateProfile)}
              noValidate
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Controller
                  name="name"
                  control={profileForm.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Full Name</FieldLabel>
                      <Input {...field} id={field.name} aria-invalid={fieldState.invalid} />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />

                <Controller
                  name="username"
                  control={profileForm.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Username</FieldLabel>
                      <Input {...field} id={field.name} aria-invalid={fieldState.invalid} />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Email (read only)</FieldLabel>
                  <Input value={user.email} disabled />
                </Field>
                <Field>
                  <FieldLabel>Permanent UID (immutable)</FieldLabel>
                  <Input value={user.uid} disabled className="font-mono" />
                </Field>
              </div>

              <Button type="submit" size="sm" disabled={profileForm.formState.isSubmitting}>
                {profileForm.formState.isSubmitting && (
                  <Loader2 className="size-4 animate-spin" />
                )}
                <span>Save Profile</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Change Password</CardTitle>
            <CardDescription>
              Provide your current password to set a new one. Administrators can also reset user passwords from the Admin Panel.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={passwordForm.handleSubmit(handleChangePassword)}
              noValidate
              className="space-y-4"
            >
              <Controller
                name="currentPassword"
                control={passwordForm.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Current Password</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      type="password"
                      autoComplete="current-password"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Controller
                  name="newPassword"
                  control={passwordForm.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>New Password</FieldLabel>
                      <Input
                        {...field}
                        id={field.name}
                        type="password"
                        autoComplete="new-password"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  name="confirmPassword"
                  control={passwordForm.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Confirm New Password</FieldLabel>
                      <Input
                        {...field}
                        id={field.name}
                        type="password"
                        autoComplete="new-password"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>

              <Button type="submit" size="sm" disabled={passwordForm.formState.isSubmitting}>
                {passwordForm.formState.isSubmitting && (
                  <Loader2 className="size-4 animate-spin" />
                )}
                <span>Update Password</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <QrProfileCard uid={user.uid} profileUrl={profileUrl} showOpenLink />
        <Card>
          <CardContent className="space-y-2 p-4 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Member Since</span>
              <span>{formatDateShort(user.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Public Profile</span>
              <span className="font-mono">/u/{user.uid}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
