import type { Prisma } from "@prisma/client";

import { diversifyFeed } from "@/lib/feed/score";
import { buildMemoryWhere, type MemoryFilters } from "@/lib/memories/filters";
import { matchesSidebarSelections } from "@/lib/memories/sidebar-filtering";
import { prisma } from "@/lib/prisma";

const FEED_MEMORY_INCLUDE = {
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
} satisfies Prisma.MemoryInclude;

export type FeedMemoryRecord = Prisma.MemoryGetPayload<{
  include: typeof FEED_MEMORY_INCLUDE;
}>;

function prioritizeOwnSidebarMatches<T extends FeedMemoryRecord>(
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

export async function getFeedPage({
  filters,
  viewerUserId,
  eventId,
  userId,
  cursor,
  limit,
}: {
  filters: MemoryFilters;
  viewerUserId: string;
  eventId?: string | null;
  userId?: string | null;
  cursor?: string | null;
  limit: number;
}) {
  const cursorMemory = cursor
    ? await prisma.memory.findUnique({
        where: { id: cursor },
        select: { id: true, feedScore: true, createdAt: true },
      })
    : null;

  const baseWhere = buildMemoryWhere(filters);
  const whereClause: Prisma.MemoryWhereInput = {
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
    take: limit + 1,
    include: FEED_MEMORY_INCLUDE,
  });

  const { prioritized: filterMatchedOwnMemories, remaining: feedCandidateMemories } =
    cursor
      ? { prioritized: [] as typeof memories, remaining: memories }
      : prioritizeOwnSidebarMatches(memories, viewerUserId, {
          teams: filters.teams,
          stadiums: filters.stadiums,
        });

  const prioritizedIds = new Set(filterMatchedOwnMemories.map(item => item.id));
  const diversified = diversifyFeed(
    feedCandidateMemories.filter(item => !prioritizedIds.has(item.id)),
    2,
  );
  const feedItems = [...filterMatchedOwnMemories, ...diversified];
  const hasNextPage = feedItems.length > limit;
  const items = hasNextPage ? feedItems.slice(0, limit) : feedItems;
  const nextCursor = hasNextPage ? items[items.length - 1]?.id ?? null : null;

  return {
    items,
    nextCursor,
    hasNextPage,
  };
}
