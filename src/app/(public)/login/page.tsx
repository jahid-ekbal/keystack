import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/guards";
import { ensureBootstrapSeed } from "@/lib/auth/seed-bootstrap";
import { LoginForm } from "@/components/features/auth/LoginForm";
import { ThemedVaultBackdrop } from "@/components/shared/ThemedVaultBackdrop";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In | KeyStack",
};

const LoginPage = async () => {
  await ensureBootstrapSeed();
  const session = await getServerSession();
  if (session) {
    redirect(session.user.role === "admin" ? "/admin" : "/dashboard");
  }

  return (
    <div className="relative flex min-h-[calc(100dvh-9rem)] items-center justify-center overflow-hidden px-6 py-12">
      <ThemedVaultBackdrop />
      <div className="relative z-10 flex w-full justify-center">
        <Suspense
          fallback={
            <div className="bg-card h-96 w-full max-w-md animate-pulse rounded-2xl border" />
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
};

export default LoginPage;
