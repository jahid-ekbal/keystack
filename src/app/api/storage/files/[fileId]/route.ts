import { NextResponse } from "next/server";
import { getAppAccessOrNull } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import {
  deleteObjectFromS3,
  getPresignedDownloadUrl,
  isStorageConfigured,
} from "@/lib/storage/b2";

export const runtime = "nodejs";

export const GET = async (
  _req: Request,
  context: { params: Promise<{ fileId: string }> },
) => {
  const { fileId } = await context.params;
  const record = await prisma.protectedFile.findUnique({
    where: { id: fileId },
  });
  if (!record) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
  const access = await getAppAccessOrNull(record.appId);
  if (!access) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { error: "Storage not configured" },
      { status: 503 },
    );
  }
  const downloadUrl = await getPresignedDownloadUrl({
    key: record.b2Key,
    fileName: record.name,
    expiresInSeconds: 120,
  });
  return NextResponse.json({ ok: true, downloadUrl, name: record.name });
};

export const DELETE = async (
  _req: Request,
  context: { params: Promise<{ fileId: string }> },
) => {
  const { fileId } = await context.params;
  const record = await prisma.protectedFile.findUnique({
    where: { id: fileId },
  });
  if (!record) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
  const access = await getAppAccessOrNull(record.appId);
  if (!access) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (isStorageConfigured()) {
    await deleteObjectFromS3(record.b2Key).catch(() => {});
  }
  await prisma.protectedFile.delete({ where: { id: fileId } });
  return NextResponse.json({ ok: true });
};
