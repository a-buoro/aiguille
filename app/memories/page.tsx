import { Suspense } from "react";

import { FeedHeader } from "@/components/aiguille/feed-header";
import { LocalSetupHint } from "@/components/aiguille/local-setup-hint";
import { MemoryMasonry } from "@/components/aiguille/memory-masonry";
import type { MemoryCardModel } from "@/components/aiguille/memory-types";
import { buildMemoryWhere, memoryOrderBy, parseMemoryFilters } from "@/lib/memories/filters";
import { isDatabaseConfigured } from "@/lib/is-database-configured";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Memories",
  description: "Sporting memories on L'Aiguille",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function MemoriesHomePage({ searchParams }: Props) {
  const filters = parseMemoryFilters(await searchParams);

  if (!isDatabaseConfigured()) {
    return (
      <>
        <Suspense
          fallback={<div className="mb-14 h-24 max-w-md bg-white/[0.04] animate-pulse md:mb-16" />}
        >
          <FeedHeader memoryCount={0} />
        </Suspense>
        <LocalSetupHint />
        <MemoryMasonry memories={[]} />
      </>
    );
  }

  const where = buildMemoryWhere(filters);

  const [totalCount, memories] = await Promise.all([
    prisma.memory.count({ where }),
    prisma.memory.findMany({
      where,
      orderBy: memoryOrderBy(filters.sort),
      take: 240,
      include: {
        match: true,
        profile: { select: { handle: true } },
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
    }),
  ]);

  const pinnedMode = filters.teams.length > 0 || filters.stadiums.length > 0;
  const orderedMemories = pinnedMode
    ? [...memories].sort((a, b) => {
        const pri = (m: (typeof memories)[number]) => {
          const checks: Record<"football" | "stadium", boolean> = {
            football: filters.teams.some(
              t => m.match.team1Name === t || m.match.team2Name === t,
            ),
            stadium: filters.stadiums.some(s => m.match.venue === s),
          };
          for (let i = 0; i < filters.sectionOrder.length; i += 1) {
            if (checks[filters.sectionOrder[i]]) return i;
          }
          return 99;
        };
        const pa = pri(a);
        const pb = pri(b);
        if (pa !== pb) return pa - pb;
        const delta = a.createdAt.getTime() - b.createdAt.getTime();
        return filters.sort === "oldest" ? delta : -delta;
      })
    : memories;
  const displayMemories = orderedMemories.slice(0, 60);

  const cards: MemoryCardModel[] = displayMemories.map(m => ({
    id: m.id,
    description: m.description,
    rating: m.rating,
    profileHandle: m.profile.handle,
    media: m.media,
    match: {
      team1Name: m.match.team1Name,
      team2Name: m.match.team2Name,
      score1: m.match.score1,
      score2: m.match.score2,
      playAt: m.match.playAt,
    },
  }));

  return (
    <>
      <Suspense fallback={<div className="mb-14 h-24 max-w-md bg-white/[0.04] animate-pulse md:mb-16" />}>
        <FeedHeader memoryCount={totalCount} />
      </Suspense>
      {filters.q ? (
        <p className="mb-6 font-sans text-sm text-white/50 md:mb-8 md:text-base">
          <span className="text-white/35">Results for </span>
          <span className="text-white/80">&ldquo;{filters.q}&rdquo;</span>
          <span className="mx-2 text-white/25">·</span>
          <span className="tabular-nums text-white/45">{displayMemories.length} shown</span>
        </p>
      ) : null}
      <MemoryMasonry memories={cards} />
    </>
  );
}
