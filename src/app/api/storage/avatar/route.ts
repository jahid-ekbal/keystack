import { NextResponse } from "next/server";
import sharp from "sharp";
import { getServerSession } from "@/lib/auth/guards";
import prisma from "@/lib/dbClient/prisma";
import {
  deleteObjectFromS3,
  isStorageConfigured,
  uploadBufferToS3,
} from "@/lib/storage/b2";

export const runtime = "nodejs";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const POST = async (req: Request) => {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json(
      {
        error:
          "Backblaze B2 credentials are not configured yet. Set S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY in .env.",
      },
      { status: 503 },
    );
  }

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image file provided." }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, WebP, or GIF images are allowed." },
      { status: 400 },
    );
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return NextResponse.json(
      { error: "Avatar image must be 5 MB or smaller." },
      { status: 400 },
    );
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const optimized = await sharp(rawBuffer)
    .rotate()
    .resize(256, 256, { fit: "cover", position: "center" })
    .webp({ quality: 84 })
    .toBuffer();

  const uid = (session.user as { uid?: string }).uid;
  if (!uid) {
    return NextResponse.json({ error: "User UID missing." }, { status: 400 });
  }

  const key = `avatars/${uid}.webp`;
  try {
    await uploadBufferToS3({
      key,
      body: optimized,
      contentType: "image/webp",
      cacheControl: "public, max-age=3600",
    });
  } catch (err) {
    console.error("S3 avatar upload failed:", err);
    return NextResponse.json(
      { error: "Failed to upload avatar to Backblaze B2." },
      { status: 502 },
    );
  }

  const imageUrl = `/api/storage/avatar/${uid}?v=${Date.now()}`;
  await prisma.user.update({
    where: { id: session.user.id },
    data: { image: imageUrl },
  });

  return NextResponse.json({ ok: true, imageUrl });
};

export const DELETE = async () => {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const uid = (session.user as { uid?: string }).uid;
  if (uid && isStorageConfigured()) {
    await deleteObjectFromS3(`avatars/${uid}.webp`).catch(() => {});
  }
  await prisma.user.update({
    where: { id: session.user.id },
    data: { image: null },
  });
  return NextResponse.json({ ok: true });
};
