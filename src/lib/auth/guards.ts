import { headers } from "next/headers";
import { redirect } from "next/navigation";
import prisma from "@/lib/dbClient/prisma";
import { auth, type AuthSession } from "./auth";

export const getServerSession = async (): Promise<AuthSession | null> => {
  return await auth.api.getSession({
    headers: await headers(),
  });
};

export const requireSession = async (): Promise<AuthSession> => {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  return session;
};

export const requireAdmin = async (): Promise<AuthSession> => {
  const session = await requireSession();
  if (session.user.role !== "admin") {
    redirect("/dashboard");
  }
  return session;
};

export const getSessionOrThrow = async (): Promise<AuthSession> => {
  const session = await getServerSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
};

export const getAdminOrThrow = async (): Promise<AuthSession> => {
  const session = await getSessionOrThrow();
  if (session.user.role !== "admin") {
    throw new Error("FORBIDDEN");
  }
  return session;
};

export const requireAppAccess = async (appId: string) => {
  const session = await requireSession();
  const app = await prisma.application.findUnique({
    where: { id: appId },
  });
  if (!app) {
    return null;
  }
  if (session.user.role !== "admin" && app.ownerId !== session.user.id) {
    redirect("/apps");
  }
  return { session, app };
};

export const getAppAccessOrNull = async (appId: string) => {
  const session = await getServerSession();
  if (!session) return null;
  const app = await prisma.application.findUnique({
    where: { id: appId },
  });
  if (!app) return null;
  if (session.user.role !== "admin" && app.ownerId !== session.user.id) {
    return null;
  }
  return { session, app };
};

export const getClientIp = (req: Request): string => {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "127.0.0.1";
  }
  return req.headers.get("x-real-ip")?.trim() || "127.0.0.1";
};

export const recordPlatformAudit = async (params: {
  actorId?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}): Promise<void> => {
  try {
    await prisma.platformAuditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        targetType: params.targetType ?? null,
        targetId: params.targetId ?? null,
        metadata: params.metadata
          ? JSON.parse(JSON.stringify(params.metadata))
          : undefined,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to record platform audit log:", err);
  }
};
