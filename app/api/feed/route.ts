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

type FeedMemory = {
  id: string;
  profileId: string;
  profile: { userId: string };
  match: Parameters<typeof matchesSidebarSelections>[0]["match"];
  locationName?: string | null;
};

function prioritizeOwnSidebarMatches<T extends FeedMemory>(
  memories: T[],
  viewerUserId: string,
  filters: { teams: string[]; stadiums: string[] },
) {
  const hasSidebarFilters = filters.teams.length > 0 || filters.stadiums.length > 0;
  if (!hasSidebarFilters) {
    return {
      prioritized: [] as T[],
      remaining: memories,
    };
  }

  const prioritized: T[] = [];
  const remaining: T[] = [];

  for (const memory of memories) {
    if (memory.profile.userId === viewerUserId && matchesSidebarSelections(memory, filters)) {
      prioritized.push(memory);
    } else {
      remaining.push(memory);
    }
  }

  return { prioritized, remaining };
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
    take: cursor ? Math.max(limit + 1, 80) : Math.max(limit + 1, 160),
    include: {
      match: true,
      _count: { select: { comments: true } },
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

  const { prioritized: filterMatchedOwnMemories, remaining: feedCandidateMemories } =
    cursor
      ? { prioritized: [] as typeof memories, remaining: memories }
      : prioritizeOwnSidebarMatches(memories, session.user.id, {
          teams: filters.teams,
          stadiums: filters.stadiums,
        });
  const prioritizedIds = new Set(filterMatchedOwnMemories.map(item => item.id));
  const diversified = diversifyFeed(feedCandidateMemories.filter(item => !prioritizedIds.has(item.id)), 2);
  const feedItems = [...filterMatchedOwnMemories, ...diversified];
  const hasNextPage = feedItems.length > limit;
  const items = hasNextPage ? feedItems.slice(0, limit) : feedItems;
  const nextCursor = hasNextPage ? items[items.length - 1]?.id ?? null : null;

  return NextResponse.json({
    items: items.map(item => toMemoryCardModel(item, lang)),
    nextCursor,
    hasNextPage,
  });
}
