import crypto from "node:crypto";
import { NextResponse } from "next/server";
import z from "zod";
import { getAppAccessOrNull } from "@/lib/auth/guards";
import { getPresignedUploadUrl, isStorageConfigured } from "@/lib/storage/b2";

export const runtime = "nodejs";

const presignSchema = z.object({
  appId: z.string().min(1),
  fileName: z.string().trim().min(1).max(160),
  contentType: z.string().trim().min(1).max(120),
  sizeBytes: z.number().int().positive().max(1024 * 1024 * 500),
});

export const POST = async (req: Request) => {
  if (!isStorageConfigured()) {
    return NextResponse.json(
      {
        error:
          "Backblaze B2 credentials are not configured yet. Set S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY in .env.",
      },
      { status: 503 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = presignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid upload parameters", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const access = await getAppAccessOrNull(parsed.data.appId);
  if (!access) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const safeName = parsed.data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const b2Key = `apps/${access.app.id}/${crypto.randomUUID()}-${safeName}`;

  const uploadUrl = await getPresignedUploadUrl({
    key: b2Key,
    contentType: parsed.data.contentType,
    expiresInSeconds: 300,
  });

  return NextResponse.json({
    ok: true,
    uploadUrl,
    b2Key,
  });
};
