import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const { id } = await context.params;
  const photoId = id.trim();
  if (!photoId) {
    return NextResponse.json({ error: "missing_photo_id" }, { status: 400 });
  }

  const media = await prisma.memoryMedia.findFirst({
    where: {
      id: photoId,
      profileId: authResult.profile.id,
    },
    select: {
      status: true,
      thumbUrl: true,
      smallUrl: true,
      mediumUrl: true,
      error: true,
    },
  });

  if (!media) {
    return NextResponse.json({ error: "photo_not_found" }, { status: 404 });
  }

  return NextResponse.json({
    status: media.status,
    thumbUrl: media.thumbUrl,
    smallUrl: media.smallUrl,
    mediumUrl: media.mediumUrl,
    error: media.error,
  });
}
