"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Fingerprint, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { BorderBeam } from "@/components/magicui/border-beam";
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
import { authClient, signIn } from "@/lib/auth/auth-client";
import { loginSchema, type LoginInput } from "@/lib/zodSchema";

export const LoginForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const initialTwoFactor = searchParams.get("twoFactor") === "1";

  const [requiresTwoFactor, setRequiresTwoFactor] = useState(initialTwoFactor);
  const [totpCode, setTotpCode] = useState("");
  const [verifying2fa, setVerifying2fa] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);

  const {
    handleSubmit,
    control,
    formState: { isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: "",
      password: "",
    },
    mode: "all",
  });

  const redirectAfterLogin = async () => {
    const sessionRes = await authClient.getSession();
    const role = sessionRes.data?.user?.role;
    if (nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")) {
      if (nextPath.startsWith("/admin") && role !== "admin") {
        router.push("/dashboard");
      } else {
        router.push(nextPath as never);
      }
      router.refresh();
      return;
    }
    router.push((role === "admin" ? "/admin" : "/dashboard") as never);
    router.refresh();
  };

  const onSubmit = async (values: LoginInput) => {
    const isEmail = values.identifier.includes("@");
    try {
      const res = isEmail
        ? await signIn.email({
            email: values.identifier,
            password: values.password,
          })
        : await signIn.username({
            username: values.identifier,
            password: values.password,
          });

      if (res.error) {
        toast.add({
          title: "Sign in failed",
          description: res.error.message || "Invalid credentials.",
        });
        return;
      }

      if (
        res.data &&
        "twoFactorRedirect" in res.data &&
        res.data.twoFactorRedirect
      ) {
        setRequiresTwoFactor(true);
        return;
      }

      toast.add({
        title: "Welcome back",
        description: "Signed in successfully.",
      });
      await redirectAfterLogin();
    } catch {
      toast.add({
        title: "Sign in error",
        description: "Unable to complete sign in.",
      });
    }
  };

  const handleVerifyTotp = async () => {
    if (totpCode.trim().length < 6) {
      toast.add({
        title: "Invalid code",
        description: "Enter your 6-digit authenticator code or backup code.",
      });
      return;
    }
    setVerifying2fa(true);
    try {
      const res =
        totpCode.trim().length === 6 && /^\d+$/.test(totpCode.trim())
          ? await authClient.twoFactor.verifyTotp({ code: totpCode.trim() })
          : await authClient.twoFactor.verifyBackupCode({
              code: totpCode.trim(),
            });

      if (res.error) {
        toast.add({
          title: "Verification failed",
          description: res.error.message || "Code rejected.",
        });
        return;
      }
      toast.add({
        title: "Verified",
        description: "Two-factor authentication complete.",
      });
      await redirectAfterLogin();
    } finally {
      setVerifying2fa(false);
    }
  };

  const handlePasskeySignIn = async () => {
    setPasskeyLoading(true);
    try {
      const res = await authClient.signIn.passkey();
      if (res?.error) {
        toast.add({
          title: "Passkey sign in failed",
          description: res.error.message || "Could not verify passkey.",
        });
        return;
      }
      await redirectAfterLogin();
    } catch {
      toast.add({
        title: "Passkey unavailable",
        description: "No passkey could be verified on this device.",
      });
    } finally {
      setPasskeyLoading(false);
    }
  };

  if (requiresTwoFactor) {
    return (
      <Card className="border-border bg-card relative w-full max-w-md overflow-hidden">
        <BorderBeam size={80} duration={8} />
        <CardHeader className="text-center">
          <div className="bg-primary/10 text-primary mx-auto mb-2 flex size-11 items-center justify-center rounded-xl">
            <ShieldCheck className="size-5" />
          </div>
          <CardTitle>Two-Factor Verification</CardTitle>
          <CardDescription>
            Enter the 6-digit code from your authenticator app or a backup code.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field>
            <FieldLabel htmlFor="totp-code">Verification Code</FieldLabel>
            <Input
              id="totp-code"
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
              placeholder="123456"
              autoComplete="one-time-code"
              className="font-mono tracking-widest"
            />
          </Field>
          <Button
            type="button"
            className="w-full"
            disabled={verifying2fa}
            onClick={handleVerifyTotp}
          >
            {verifying2fa && <Loader2 className="size-4 animate-spin" />}
            <span>Verify & Continue</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => setRequiresTwoFactor(false)}
          >
            Back to password sign in
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card relative w-full max-w-md overflow-hidden">
      <BorderBeam size={90} duration={9} />
      <CardHeader className="text-center">
        <div className="bg-primary/10 text-primary mx-auto mb-2 flex size-11 items-center justify-center rounded-xl">
          <KeyRound className="size-5" />
        </div>
        <CardTitle className="font-heading text-xl">Sign in to KeyStack</CardTitle>
        <CardDescription>
          Use your email or username, or sign in with a passkey.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Controller
            name="identifier"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Email or Username</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  placeholder="admin or you@example.com"
                  aria-invalid={fieldState.invalid}
                  autoComplete="username"
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Controller
            name="password"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  type="password"
                  placeholder="••••••••"
                  aria-invalid={fieldState.invalid}
                  autoComplete="current-password"
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            <span>Sign In</span>
          </Button>
        </form>

        <div className="relative flex items-center">
          <div className="border-border flex-1 border-t" />
          <span className="text-muted-foreground px-3 text-xs uppercase">or</span>
          <div className="border-border flex-1 border-t" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={passkeyLoading}
          onClick={handlePasskeySignIn}
        >
          {passkeyLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Fingerprint className="size-4" />
          )}
          <span>Sign in with Passkey</span>
        </Button>

        <p className="text-muted-foreground text-center text-xs">
          Need an account?{" "}
          <Link href="/register" className="text-primary hover:underline">
            Create one
          </Link>
        </p>
      </CardContent>
    </Card>
  );
};
