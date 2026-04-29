import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export async function PATCH(request: Request) {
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

  const displayName =
    typeof payload.displayName === "string" ? payload.displayName.trim().slice(0, 120) : undefined;
  const image = typeof payload.image === "string" ? payload.image.trim().slice(0, 2048) : undefined;
  const favoriteClub =
    typeof payload.favoriteClub === "string" ? payload.favoriteClub.trim().slice(0, 120) : undefined;

  if (image !== undefined && image.length > 0) {
    if (!isHttpUrl(image)) {
      return NextResponse.json({ error: "invalid_image_url" }, { status: 400 });
    }
  }

  await prisma.$transaction(async tx => {
    if (image !== undefined) {
      await tx.user.update({
        where: { id: authResult.userId },
        data: { image: image || null },
      });
    }

    if (displayName !== undefined || favoriteClub !== undefined) {
      await tx.profile.update({
        where: { id: authResult.profile.id },
        data: {
          ...(displayName !== undefined ? { displayName: displayName || null } : {}),
          ...(favoriteClub !== undefined
            ? {
                favoriteClub: favoriteClub || null,
                onboardingCompletedAt: favoriteClub ? new Date() : null,
              }
            : {}),
        },
      });
    }
  });

  const refreshed = await prisma.profile.findUnique({
    where: { id: authResult.profile.id },
    select: {
      handle: true,
      displayName: true,
      favoriteClub: true,
      user: {
        select: {
          image: true,
        },
      },
    },
  });

  return NextResponse.json({
    ok: true,
    profile: refreshed,
  });
}
