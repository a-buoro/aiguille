import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { parseDescription, parseRating } from "@/lib/memories/validate";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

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

  const profile = await prisma.profile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) {
    return NextResponse.json({ error: "no_profile" }, { status: 400 });
  }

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

  const memory = await prisma.memory.create({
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

  return NextResponse.json({ id: memory.id }, { status: 201 });
}
