import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { buttonVariants } from "@/components/shadcnui/button";
import { getServerSession } from "@/lib/auth/guards";
import { ensureBootstrapSeed } from "@/lib/auth/seed-bootstrap";
import prisma from "@/lib/dbClient/prisma";
import { RegisterForm } from "@/components/features/auth/RegisterForm";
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
      <div className="flex min-h-[calc(100dvh-9rem)] items-center justify-center px-6 py-12">
        <div className="border-border bg-card w-full max-w-md space-y-4 rounded-xl border p-8 text-center">
          <div className="bg-muted text-muted-foreground mx-auto flex size-12 items-center justify-center rounded-xl">
            <Lock className="size-6" />
          </div>
          <h1 className="text-xl font-semibold">Registration Disabled</h1>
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
    <div className="flex min-h-[calc(100dvh-9rem)] items-center justify-center px-6 py-12">
      <RegisterForm />
    </div>
  );
};

export default RegisterPage;
