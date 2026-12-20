import { NextResponse } from "next/server";
import z from "zod";
import { getAppAccessOrNull } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import { headObjectFromS3, isStorageConfigured } from "@/lib/storage/b2";

export const runtime = "nodejs";

const confirmSchema = z.object({
  appId: z.string().min(1),
  b2Key: z.string().min(1),
  name: z.string().trim().min(1).max(160),
  contentType: z.string().trim().min(1).max(120),
  sizeBytes: z.number().int().positive(),
  sha256: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/)
    .optional(),
  minSubLevel: z.number().int().min(0).max(1000).default(0),
});

export const POST = async (req: Request) => {
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { error: "Storage is not configured." },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => null);
  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid file confirmation payload" },
      { status: 400 },
    );
  }

  const access = await getAppAccessOrNull(parsed.data.appId);
  if (!access) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!parsed.data.b2Key.startsWith(`apps/${access.app.id}/`)) {
    return NextResponse.json({ error: "Invalid storage key" }, { status: 400 });
  }

  const head = await headObjectFromS3(parsed.data.b2Key);
  if (!head) {
    return NextResponse.json(
      { error: "Uploaded object not found in Backblaze B2." },
      { status: 404 },
    );
  }

  const created = await prisma.protectedFile.create({
    data: {
      appId: access.app.id,
      name: parsed.data.name,
      b2Key: parsed.data.b2Key,
      sizeBytes: head.contentLength || parsed.data.sizeBytes,
      contentType: parsed.data.contentType || head.contentType,
      sha256: parsed.data.sha256?.toLowerCase() ?? null,
      minSubLevel: parsed.data.minSubLevel,
    },
  });

  return NextResponse.json({ ok: true, file: created });
};
