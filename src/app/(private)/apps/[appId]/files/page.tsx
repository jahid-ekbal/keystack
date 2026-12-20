import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilesClient } from "@/components/features/apps/FilesClient";
import { requireAppAccess } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import { isStorageConfigured } from "@/lib/storage/b2";

export const dynamic = "force-dynamic";

const AppFilesPage = async ({
  params,
}: {
  params: Promise<{ appId: string }>;
}) => {
  const { appId } = await params;
  const access = await requireAppAccess(appId);
  if (!access) notFound();

  const files = await prisma.protectedFile.findMany({
    where: { appId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Protected Files (Backblaze B2)"
        description="Store binaries, loaders, and assets privately and deliver them via POST /api/1.3/file."
      />
      <FilesClient
        appId={appId}
        storageConfigured={isStorageConfigured()}
        files={files.map((f) => ({
          id: f.id,
          name: f.name,
          sizeBytes: f.sizeBytes,
          contentType: f.contentType,
          sha256: f.sha256,
          minSubLevel: f.minSubLevel,
          downloadCount: f.downloadCount,
          createdAt: f.createdAt.toISOString(),
        }))}
      />
    </div>
  );
};

export default AppFilesPage;
