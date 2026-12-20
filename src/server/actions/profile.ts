"use server";

import { revalidatePath } from "next/cache";
import { requireSession, recordPlatformAudit } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import { profileUpdateSchema } from "@/lib/zodSchema";

export const updateProfileAction = async (raw: unknown) => {
  const session = await requireSession();
  const parsed = profileUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Invalid profile details.",
    };
  }

  const normalizedUsername = parsed.data.username.toLowerCase();
  const existing = await prisma.user.findFirst({
    where: {
      username: normalizedUsername,
      id: { not: session.user.id },
    },
    select: { id: true },
  });
  if (existing) {
    return { ok: false as const, error: "Username is already taken." };
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name: parsed.data.name,
      username: normalizedUsername,
      displayUsername: parsed.data.username,
    },
  });

  await recordPlatformAudit({
    actorId: session.user.id,
    action: "profile.updated",
    targetType: "user",
    targetId: session.user.id,
  });

  revalidatePath("/profile");
  const uid = (session.user as { uid?: string }).uid;
  if (uid) revalidatePath(`/u/${uid}`);
  return { ok: true as const };
};
