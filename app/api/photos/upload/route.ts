import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import {
  MAX_PHOTO_UPLOAD_BYTES,
  isAllowedPhotoContentType,
  photoErrorMessage,
  safeUploadExtension,
} from "@/lib/photos";
import { prisma } from "@/lib/prisma";
import { triggerDevPhotoProcessing } from "@/lib/photo-jobs";
import { uploadObject } from "@/lib/r2";

export const dynamic = "force-dynamic";

// Disable Next.js body parsing so we can handle the raw bytes ourselves.
export const config = {
  api: { bodyParser: false },
};

export async function POST(request: Request) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "invalid_form_data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "missing_file" }, { status: 400 });
  }

  const contentType = file.type.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!isAllowedPhotoContentType(contentType)) {
    return NextResponse.json({ error: "invalid_content_type" }, { status: 400 });
  }

  if (file.size <= 0 || file.size > MAX_PHOTO_UPLOAD_BYTES) {
    return NextResponse.json({ error: "invalid_size_bytes" }, { status: 400 });
  }

  const extension = safeUploadExtension(file.name, contentType);
  const key = `uploads/${authResult.userId}/${randomUUID()}.${extension}`;

  let buffer: Buffer;
  try {
    buffer = Buffer.from(await file.arrayBuffer());
  } catch {
    return NextResponse.json({ error: "could_not_read_file" }, { status: 400 });
  }

  // Create the DB record first so we have a photo ID.
  const media = await prisma.memoryMedia.create({
    data: {
      profileId: authResult.profile.id,
      status: "PROCESSING",
      originalKey: key,
      mimeType: contentType,
      sizeBytes: file.size,
      kind: "image",
    },
    select: { id: true },
  });

  // Upload to R2 server-side (no CORS required).
  try {
    await uploadObject({
      key,
      body: buffer,
      contentType,
      cacheControl: "public, max-age=31536000, immutable",
    });
  } catch (error) {
    // Roll back the DB record if the upload fails.
    await prisma.memoryMedia.delete({ where: { id: media.id } }).catch(() => null);
    return NextResponse.json(
      { error: photoErrorMessage(error, "could_not_upload") },
      { status: 500 },
    );
  }

  // Queue processing job.
  try {
    await prisma.imageJob.create({
      data: { memoryMediaId: media.id, status: "PENDING" },
    });
  } catch {
    // If job creation fails the status endpoint will still poll correctly;
    // dev processing trigger is a best-effort anyway.
  }

  triggerDevPhotoProcessing(media.id);

  return NextResponse.json({ photoId: media.id });
}
