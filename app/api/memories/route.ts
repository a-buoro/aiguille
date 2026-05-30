import { MemoryCategory } from "@prisma/client";
import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { parseDescription, parseRating } from "@/lib/memories/validate";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function optionalText(raw: unknown, maxLength = 160) {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value) return null;
  return value.slice(0, maxLength);
}

function parseCategory(raw: unknown): MemoryCategory | null {
  if (
    raw === MemoryCategory.GAMEDAY ||
    raw === MemoryCategory.STADIUM_TOUR ||
    raw === MemoryCategory.FITNESS
  ) {
    return raw;
  }
  return null;
}

function parseOccurredAt(raw: unknown): Date | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function POST(req: Request) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const limited = enforceRateLimit({
    req,
    scope: "memory:create",
    identifier: authResult.profile.id,
    limit: 12,
    windowMs: 60_000,
  });
  if (limited) return limited;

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
  const category = parseCategory(o.category) ?? MemoryCategory.GAMEDAY;
  const matchId = typeof o.matchId === "string" ? o.matchId.trim() : "";
  const title = optionalText(o.title, 180);
  const subtitle = optionalText(o.subtitle, 180);
  const locationName = optionalText(o.locationName, 180);
  const locationCity = optionalText(o.locationCity, 120);
  const locationCountry = optionalText(o.locationCountry, 120);
  const occurredAt = parseOccurredAt(o.occurredAt);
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

  const nonMatchHeadline =
    title ?? locationName ?? subtitle ?? (category === MemoryCategory.FITNESS ? "Fitness event" : "Stadium tour");

  if (category === MemoryCategory.GAMEDAY && !matchId) {
    return NextResponse.json({ error: "missing_matchId" }, { status: 400 });
  }
  if (category === MemoryCategory.STADIUM_TOUR && !locationName) {
    return NextResponse.json({ error: "missing_locationName" }, { status: 400 });
  }
  if (category === MemoryCategory.FITNESS && !nonMatchHeadline) {
    return NextResponse.json({ error: "missing_title" }, { status: 400 });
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

  const match =
    category === MemoryCategory.GAMEDAY
      ? await prisma.match.findUnique({ where: { id: matchId } })
      : null;
  if (category === MemoryCategory.GAMEDAY && !match) {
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
          category,
          matchId: match?.id ?? null,
          title: category === MemoryCategory.GAMEDAY ? null : nonMatchHeadline,
          subtitle: category === MemoryCategory.FITNESS ? subtitle : null,
          occurredAt: category === MemoryCategory.GAMEDAY ? null : occurredAt,
          locationName: category === MemoryCategory.STADIUM_TOUR ? locationName : null,
          locationCity: category === MemoryCategory.FITNESS ? locationCity : null,
          locationCountry: category === MemoryCategory.FITNESS ? locationCountry : null,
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
