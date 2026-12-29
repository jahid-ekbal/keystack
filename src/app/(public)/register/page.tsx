import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { buttonVariants } from "@/components/shadcnui/button";
import { getServerSession } from "@/lib/auth/guards";
import { ensureBootstrapSeed } from "@/lib/auth/seed-bootstrap";
import prisma from "@/lib/dbClient/prisma";
import { RegisterForm } from "@/components/features/auth/RegisterForm";
import { ThemedVaultBackdrop } from "@/components/shared/ThemedVaultBackdrop";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create Account | KeyStack",
};

const RegisterPage = async () => {
  await ensureBootstrapSeed();
  const session = await getServerSession();
  if (session) {
    redirect(session.user.role === "admin" ? "/admin" : "/dashboard");
  }

  const setting = await prisma.instanceSetting.findUnique({
    where: { id: "default" },
  });
  const allowed = setting?.publicRegistrationEnabled ?? true;

  if (!allowed) {
    return (
      <div className="relative flex min-h-[calc(100dvh-9rem)] items-center justify-center overflow-hidden px-6 py-12">
        <ThemedVaultBackdrop />
        <div className="vireo-glow-card border-border bg-card/90 relative z-10 w-full max-w-md space-y-4 rounded-2xl border p-8 text-center backdrop-blur-xl">
          <div className="bg-muted text-muted-foreground mx-auto flex size-12 items-center justify-center rounded-xl">
            <Lock className="size-6" />
          </div>
          <h1 className="font-heading text-xl font-semibold">Registration Disabled</h1>
          <p className="text-muted-foreground text-sm">
            Public registration is turned off on this KeyStack instance. Ask an
            administrator to create an account for you.
          </p>
          <Link
            href="/login"
            className={buttonVariants({ variant: "default", size: "sm" })}
          >
            Back to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[calc(100dvh-9rem)] items-center justify-center overflow-hidden px-6 py-12">
      <ThemedVaultBackdrop />
      <div className="relative z-10 flex w-full justify-center">
        <RegisterForm />
      </div>
    </div>
  );
};

export default RegisterPage;
