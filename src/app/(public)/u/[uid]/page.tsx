import { notFound } from "next/navigation";
import { Calendar } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/shadcnui/avatar";
import { QrProfileCard } from "@/components/shared/QrProfileCard";
import { ThemedVaultBackdrop } from "@/components/shared/ThemedVaultBackdrop";
import { isValidUid } from "@/lib/auth/uid";
import prisma from "@/lib/dbClient/prisma";
import { clientEnv } from "@/lib/env/clientEnv";
import { getInitials } from "@/lib/utils";
import { formatDateShort } from "@/lib/utils/formatDate";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ uid: string }>;
}): Promise<Metadata> => {
  const { uid } = await params;
  return {
    title: `UID ${uid} | KeyStack Profile`,
    description: "Public KeyStack profile card.",
  };
};

const PublicProfilePage = async ({
  params,
}: {
  params: Promise<{ uid: string }>;
}) => {
  const { uid } = await params;
  if (!isValidUid(uid)) {
    notFound();
  }

  const user = await prisma.user.findUnique({
    where: { uid },
    select: {
      uid: true,
      name: true,
      username: true,
      displayUsername: true,
      image: true,
      createdAt: true,
    },
  });

  if (!user) {
    notFound();
  }

  const profileUrl = `${clientEnv.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/u/${user.uid}`;

  return (
    <div className="relative mx-auto flex min-h-[calc(100dvh-9rem)] items-center justify-center overflow-hidden px-6 py-14">
      <ThemedVaultBackdrop />
      <div className="vireo-glow-card border-border bg-card/90 relative z-10 grid w-full max-w-2xl grid-cols-1 gap-6 rounded-3xl border p-8 shadow-2xl backdrop-blur-xl sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="space-y-4 text-center sm:text-left">
          <Avatar className="border-primary/30 mx-auto size-20 border sm:mx-0">
            {user.image && <AvatarImage src={user.image} alt={user.name} />}
            <AvatarFallback className="bg-primary/15 text-primary text-2xl font-semibold">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="font-heading text-2xl font-bold">{user.name}</h1>
            {user.username && (
              <p className="text-primary font-mono text-sm">
                @{user.displayUsername || user.username}
              </p>
            )}
          </div>
          <div className="text-muted-foreground flex items-center justify-center gap-2 text-xs sm:justify-start">
            <Calendar className="size-3.5" />
            <span>Joined {formatDateShort(user.createdAt)}</span>
          </div>
        </div>

        <QrProfileCard uid={user.uid} profileUrl={profileUrl} />
      </div>
    </div>
  );
};

export default PublicProfilePage;
