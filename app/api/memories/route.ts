import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { parseDescription, parseRating } from "@/lib/memories/validate";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const o = body as Record<string, unknown>;
  const matchId = typeof o.matchId === "string" ? o.matchId.trim() : "";
  const coUserHandles = Array.isArray(o.coUserHandles)
    ? o.coUserHandles
        .filter((v): v is string => typeof v === "string")
        .map(v => v.trim())
        .filter(Boolean)
    : [];
  const photoIds = Array.isArray(o.photoIds)
    ? [...new Set(
        o.photoIds
          .filter((v): v is string => typeof v === "string")
          .map(v => v.trim())
          .filter(Boolean),
      )]
    : [];
  if (!matchId) {
    return NextResponse.json({ error: "missing_matchId" }, { status: 400 });
  }

  const ratingResult = parseRating(o.rating);
  if (!ratingResult.ok) {
    return NextResponse.json(
      { error: "invalid_rating", hint: "Use half-stars from 0.5 to 5." },
      { status: 400 },
    );
  }

  const descResult = parseDescription(o.description);
  if (!descResult.ok) {
    return NextResponse.json({ error: "invalid_description" }, { status: 400 });
  }

  const { profile } = authResult;

  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) {
    return NextResponse.json({ error: "unknown_match" }, { status: 400 });
  }

  const uniqueCoHandles = [...new Set(coUserHandles)].filter(h => h !== profile.handle);
  const coProfiles =
    uniqueCoHandles.length > 0
      ? await prisma.profile.findMany({
          where: { handle: { in: uniqueCoHandles } },
          select: { id: true },
        })
      : [];

  if (photoIds.length > 0) {
    const validMedia = await prisma.memoryMedia.findMany({
      where: {
        id: { in: photoIds },
        profileId: profile.id,
        status: "READY",
        memoryId: null,
      },
      select: { id: true },
    });

    if (validMedia.length !== photoIds.length) {
      return NextResponse.json({ error: "invalid_photoIds" }, { status: 400 });
    }
  }

  try {
    const memory = await prisma.$transaction(async tx => {
      const created = await tx.memory.create({
        data: {
          profileId: profile.id,
          matchId: match.id,
          rating: ratingResult.value,
          description: descResult.value,
          coUsers:
            coProfiles.length > 0
              ? {
                  create: coProfiles.map(p => ({
                    profileId: p.id,
                  })),
                }
              : undefined,
        },
        select: { id: true },
      });

      for (const [index, photoId] of photoIds.entries()) {
        const updated = await tx.memoryMedia.updateMany({
          where: {
            id: photoId,
            profileId: profile.id,
            status: "READY",
            memoryId: null,
          },
          data: {
            memoryId: created.id,
            sortOrder: index,
          },
        });

        if (updated.count !== 1) {
          throw new Error("invalid_photoIds");
        }
      }

      return created;
    });

    return NextResponse.json({ id: memory.id }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_photoIds") {
      return NextResponse.json({ error: "invalid_photoIds" }, { status: 400 });
    }

    return NextResponse.json({ error: "could_not_save_memory" }, { status: 500 });
  }
}
