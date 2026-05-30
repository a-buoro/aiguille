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
import { getPresignedUploadUrl } from "@/lib/r2";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const limited = enforceRateLimit({
    req: request,
    scope: "photo:presign",
    identifier: authResult.profile.id,
    limit: 40,
    windowMs: 60_000,
  });
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const filename = typeof payload.filename === "string" ? payload.filename.trim() : "";
  const contentType =
    typeof payload.contentType === "string" ? payload.contentType.trim() : "";
  const sizeBytes = typeof payload.sizeBytes === "number" ? payload.sizeBytes : NaN;

  if (!filename) {
    return NextResponse.json({ error: "missing_filename" }, { status: 400 });
  }

  if (!isAllowedPhotoContentType(contentType)) {
    return NextResponse.json({ error: "invalid_content_type" }, { status: 400 });
  }

  if (
    !Number.isFinite(sizeBytes) ||
    sizeBytes <= 0 ||
    sizeBytes > MAX_PHOTO_UPLOAD_BYTES
  ) {
    return NextResponse.json({ error: "invalid_size_bytes" }, { status: 400 });
  }

  try {
    const extension = safeUploadExtension(filename, contentType);
    const key = `uploads/${authResult.userId}/${randomUUID()}.${extension}`;

    const media = await prisma.memoryMedia.create({
      data: {
        profileId: authResult.profile.id,
        status: "PROCESSING",
        originalKey: key,
        mimeType: contentType,
        sizeBytes,
        kind: "image",
      },
      select: { id: true },
    });

    const uploadUrl = await getPresignedUploadUrl(
      key,
      contentType,
      MAX_PHOTO_UPLOAD_BYTES,
    );

    return NextResponse.json({
      uploadUrl,
      photoId: media.id,
      key,
    });
  } catch (error) {
    return NextResponse.json(
      { error: photoErrorMessage(error, "could_not_presign_upload") },
      { status: 500 },
    );
  }
}
