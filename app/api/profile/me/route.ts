import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function isPrivateHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/\.$/, "");
  if (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized === "0.0.0.0"
  ) {
    return true;
  }

  if (normalized === "::1" || normalized.startsWith("fc") || normalized.startsWith("fd")) {
    return true;
  }

  const parts = normalized.split(".").map(part => Number(part));
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }

  const [first, second] = parts;
  return (
    first === 10 ||
    first === 127 ||
    first === 0 ||
    (first === 100 && second >= 64 && second <= 127) ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168) ||
    (first === 198 && (second === 18 || second === 19)) ||
    first >= 224
  );
}

function isPublicHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && !isPrivateHostname(parsed.hostname);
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
    if (!isPublicHttpsUrl(image)) {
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
