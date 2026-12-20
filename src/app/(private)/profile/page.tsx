import { PageHeader } from "@/components/shared/PageHeader";
import { ProfileClient } from "@/components/features/profile/ProfileClient";
import { requireSession } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import { clientEnv } from "@/lib/env/clientEnv";
import { isStorageConfigured } from "@/lib/storage/b2";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profile | KeyStack",
};

const ProfilePage = async () => {
  const session = await requireSession();
  const dbUser = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      username: true,
      uid: true,
      image: true,
      createdAt: true,
    },
  });

  const profileUrl = `${clientEnv.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/u/${dbUser.uid}`;

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Profile & Identity"
        description="Manage your public identity, Backblaze B2 avatar, permanent numeric UID, and password."
      />
      <ProfileClient
        user={{
          ...dbUser,
          username: dbUser.username ?? "",
          createdAt: dbUser.createdAt.toISOString(),
        }}
        profileUrl={profileUrl}
        storageConfigured={isStorageConfigured()}
      />
    </div>
  );
};

export default ProfilePage;
