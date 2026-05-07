import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { triggerDevPhotoProcessing } from "@/lib/photo-jobs";
import { photoErrorMessage } from "@/lib/photos";
import { prisma } from "@/lib/prisma";
import { assertValidPhotoObjectMetadata, headObject } from "@/lib/r2";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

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
  const photoId = typeof payload.photoId === "string" ? payload.photoId.trim() : "";
  if (!photoId) {
    return NextResponse.json({ error: "missing_photo_id" }, { status: 400 });
  }

  const media = await prisma.memoryMedia.findFirst({
    where: {
      id: photoId,
      profileId: authResult.profile.id,
    },
    select: {
      id: true,
      originalKey: true,
      status: true,
    },
  });

  if (!media) {
    return NextResponse.json({ error: "photo_not_found" }, { status: 404 });
  }

  if (media.status === "READY") {
    return NextResponse.json({ ok: true });
  }

  try {
    const metadata = await headObject(media.originalKey);
    assertValidPhotoObjectMetadata(metadata);
  } catch (error) {
    const message = photoErrorMessage(error, "upload_not_found");
    await prisma.memoryMedia.update({
      where: { id: media.id },
      data: {
        status: "ERROR",
        error: message,
      },
    });
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    await prisma.$transaction([
      prisma.memoryMedia.update({
        where: { id: media.id },
        data: {
          status: "PROCESSING",
          error: null,
        },
      }),
      prisma.imageJob.upsert({
        where: { memoryMediaId: media.id },
        create: {
          memoryMediaId: media.id,
          status: "PENDING",
        },
        update: {
          status: "PENDING",
          attempts: 0,
          error: null,
          processedAt: null,
        },
      }),
    ]);

    triggerDevPhotoProcessing(media.id);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: photoErrorMessage(error, "could_not_confirm_upload") },
      { status: 500 },
    );
  }
}
