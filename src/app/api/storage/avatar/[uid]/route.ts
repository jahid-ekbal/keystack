import { NextResponse } from "next/server";
import { isValidUid } from "@/lib/auth/uid";
import { getObjectBufferFromS3, isStorageConfigured } from "@/lib/storage/b2";

export const runtime = "nodejs";

export const GET = async (
  _req: Request,
  context: { params: Promise<{ uid: string }> },
) => {
  const { uid } = await context.params;
  if (!isValidUid(uid)) {
    return NextResponse.json({ error: "Invalid UID" }, { status: 400 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { error: "Storage not configured" },
      { status: 503 },
    );
  }

  const obj = await getObjectBufferFromS3(`avatars/${uid}.webp`);
  if (!obj) {
    return NextResponse.json({ error: "Avatar not found" }, { status: 404 });
  }

  return new NextResponse(Buffer.from(obj.body), {
    status: 200,
    headers: {
      "Content-Type": obj.contentType || "image/webp",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
};
