import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { parseDescription } from "@/lib/memories/validate";
import { prisma } from "@/lib/prisma";
import { deletePhotoObjects } from "@/lib/r2";

export const dynamic = "force-dynamic";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: Params) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const { id } = await params;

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
  const descResult = parseDescription(payload.description);
  if (!descResult.ok) {
    return NextResponse.json({ error: "invalid_description" }, { status: 400 });
  }

  const requestedPhotoIds = Array.isArray(payload.photoIds)
    ? [
        ...new Set(
          payload.photoIds
            .filter((value): value is string => typeof value === "string")
            .map(value => value.trim())
            .filter(Boolean),
        ),
      ]
    : [];

  const existingMemory = await prisma.memory.findFirst({
    where: {
      id,
      profileId: authResult.profile.id,
    },
    select: {
      id: true,
      profileId: true,
      media: {
        select: { id: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!existingMemory) {
    return NextResponse.json({ error: "memory_not_found" }, { status: 404 });
  }

  const existingPhotoIds = existingMemory.media.map(media => media.id);
  const retainedPhotoIds = requestedPhotoIds.filter(photoId => existingPhotoIds.includes(photoId));
  const newPhotoIds = requestedPhotoIds.filter(photoId => !existingPhotoIds.includes(photoId));

  if (newPhotoIds.length > 0) {
    const validNewMedia = await prisma.memoryMedia.findMany({
      where: {
        id: { in: newPhotoIds },
        profileId: authResult.profile.id,
        status: "READY",
        memoryId: null,
      },
      select: { id: true },
    });

    if (validNewMedia.length !== newPhotoIds.length) {
      return NextResponse.json({ error: "invalid_photoIds" }, { status: 400 });
    }
  }

  try {
    await prisma.$transaction(async tx => {
      await tx.memory.update({
        where: { id: existingMemory.id },
        data: {
          description: descResult.value,
        },
      });

      const removedPhotoIds = existingPhotoIds.filter(photoId => !requestedPhotoIds.includes(photoId));
      if (removedPhotoIds.length > 0) {
        await tx.memoryMedia.updateMany({
          where: {
            id: { in: removedPhotoIds },
            profileId: authResult.profile.id,
            memoryId: existingMemory.id,
          },
          data: {
            memoryId: null,
          },
        });
      }

      for (const [index, photoId] of requestedPhotoIds.entries()) {
        const isExisting = retainedPhotoIds.includes(photoId);
        const updated = await tx.memoryMedia.updateMany({
          where: isExisting
            ? {
                id: photoId,
                profileId: authResult.profile.id,
                memoryId: existingMemory.id,
              }
            : {
                id: photoId,
                profileId: authResult.profile.id,
                status: "READY",
                memoryId: null,
              },
          data: {
            memoryId: existingMemory.id,
            sortOrder: index,
          },
        });

        if (updated.count !== 1) {
          throw new Error("invalid_photoIds");
        }
      }
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_photoIds") {
      return NextResponse.json({ error: "invalid_photoIds" }, { status: 400 });
    }

    return NextResponse.json({ error: "could_not_update_memory" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const { id } = await params;

  const existingMemory = await prisma.memory.findFirst({
    where: {
      id,
      profileId: authResult.profile.id,
    },
    select: {
      id: true,
      media: { select: { id: true, originalKey: true } },
    },
  });

  if (!existingMemory) {
    return NextResponse.json({ error: "memory_not_found" }, { status: 404 });
  }

  try {
    await prisma.memory.delete({ where: { id: existingMemory.id } });
  } catch {
    return NextResponse.json({ error: "could_not_delete_memory" }, { status: 500 });
  }

  // Best-effort storage cleanup; the DB rows are already gone.
  await Promise.all(
    existingMemory.media.map(media =>
      deletePhotoObjects({ photoId: media.id, originalKey: media.originalKey }),
    ),
  );

  return NextResponse.json({ ok: true });
}
