import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/guards";
import { ensureBootstrapSeed } from "@/lib/auth/seed-bootstrap";
import { LoginForm } from "@/components/features/auth/LoginForm";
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
    <div className="flex min-h-[calc(100dvh-9rem)] items-center justify-center px-6 py-12">
      <Suspense fallback={<div className="bg-card h-96 w-full max-w-md animate-pulse rounded-xl border" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
};

export default LoginPage;
