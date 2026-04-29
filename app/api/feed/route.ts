import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { diversifyFeed } from "@/lib/feed/score";
import { buildMemoryWhere, parseMemoryFilters } from "@/lib/memories/filters";
import { getMemoriesLang } from "@/lib/memories/lang";
import { toMemoryCardModel } from "@/lib/memories/presentation";
import { matchesSidebarSelections } from "@/lib/memories/sidebar-filtering";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function parseLimit(raw: string | null): number {
  if (!raw) return 20;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 20;
  return Math.min(50, Math.max(1, Math.floor(parsed)));
}

export async function GET(request: Request) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const cursor = url.searchParams.get("cursor");
  const limit = parseLimit(url.searchParams.get("limit"));
  const eventId = url.searchParams.get("eventId");
  const userId = url.searchParams.get("userId");
  const filters = parseMemoryFilters(url.searchParams);
  const lang = getMemoriesLang(Object.fromEntries(url.searchParams.entries()));

  const cursorMemory = cursor
    ? await prisma.memory.findUnique({
        where: { id: cursor },
        select: { id: true, feedScore: true, createdAt: true },
      })
    : null;

  const baseWhere = buildMemoryWhere(filters);
  const whereClause = {
    AND: [
      baseWhere,
      eventId ? { matchId: eventId } : {},
      userId ? { profile: { userId } } : {},
      cursorMemory
        ? {
            OR: [
              { feedScore: { lt: cursorMemory.feedScore } },
              {
                AND: [
                  { feedScore: cursorMemory.feedScore },
                  { createdAt: { lt: cursorMemory.createdAt } },
                ],
              },
            ],
          }
        : {},
    ],
  };

  const memories = await prisma.memory.findMany({
    where: whereClause,
    orderBy: [{ feedScore: "desc" }, { createdAt: "desc" }],
    take: Math.max(limit + 1, 120),
    include: {
      match: true,
      profile: { select: { id: true, handle: true, userId: true } },
      media: {
        where: { status: "READY" },
        orderBy: { sortOrder: "asc" },
        take: 4,
        select: {
          id: true,
          url: true,
          thumbUrl: true,
          smallUrl: true,
          mediumUrl: true,
          caption: true,
        },
      },
    },
  });

  const filteredMemories = memories.filter(memory =>
    matchesSidebarSelections(memory, {
      teams: filters.teams,
      stadiums: filters.stadiums,
    }),
  );

  const diversified = diversifyFeed(filteredMemories, 2);
  const hasNextPage = diversified.length > limit;
  const items = hasNextPage ? diversified.slice(0, limit) : diversified;
  const nextCursor = hasNextPage ? items[items.length - 1]?.id ?? null : null;

  return NextResponse.json({
    items: items.map(item => toMemoryCardModel(item, lang)),
    nextCursor,
    hasNextPage,
  });
}
