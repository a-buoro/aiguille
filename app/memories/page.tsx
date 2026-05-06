import { Suspense } from "react";

import { auth } from "@/auth";
import { FavoriteClubOnboardingDialog } from "@/components/aiguille/favorite-club-onboarding-dialog";
import { FeedStream } from "@/components/aiguille/feed-stream";
import { FeedHeader } from "@/components/aiguille/feed-header";
import { LocalSetupHint } from "@/components/aiguille/local-setup-hint";
import { MemoryMasonry } from "@/components/aiguille/memory-masonry";
import type { MemoryCardModel } from "@/components/aiguille/memory-types";
import { getMemoriesLang } from "@/lib/memories/lang";
import { toMemoryCardModel } from "@/lib/memories/presentation";
import { buildMemoryWhere, memoryOrderBy, parseMemoryFilters } from "@/lib/memories/filters";
import { matchesSidebarSelections } from "@/lib/memories/sidebar-filtering";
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

type FeedMemory = {
  id: string;
  profileId: string;
  createdAt: Date;
};

function rankFeedMemories<T extends FeedMemory>(
  memories: T[],
  followedProfileIds: Set<string>,
  currentProfileId: string | null,
) {
  if (!memories.length) return memories;

  const nowMs = Date.now();
  const halfLifeHours = 72;
  const scored = memories.map(memory => {
    const ageHours = Math.max(0, (nowMs - memory.createdAt.getTime()) / 3_600_000);
    const recencyScore = Math.exp(-Math.log(2) * (ageHours / halfLifeHours));
    const followBoost = followedProfileIds.has(memory.profileId) ? 1.2 : 0;
    const selfBoost = currentProfileId && memory.profileId === currentProfileId ? 0.4 : 0;
    return {
      memory,
      baseScore: recencyScore + followBoost + selfBoost,
    };
  });

  const ranked: T[] = [];
  let previousProfileId: string | null = null;
  let streak = 0;

  while (scored.length) {
    let bestIndex = 0;
    let bestScore = Number.NEGATIVE_INFINITY;

    for (let index = 0; index < scored.length; index += 1) {
      const candidate = scored[index];
      const sameAuthorPenalty =
        previousProfileId && candidate.memory.profileId === previousProfileId ? 0.35 * (streak + 1) : 0;
      const finalScore = candidate.baseScore - sameAuthorPenalty;
      if (finalScore > bestScore) {
        bestScore = finalScore;
        bestIndex = index;
      }
    }

    const [next] = scored.splice(bestIndex, 1);
    ranked.push(next.memory);
    if (next.memory.profileId === previousProfileId) {
      streak += 1;
    } else {
      previousProfileId = next.memory.profileId;
      streak = 0;
    }
  }

  return ranked;
}

function applyDiscoveryQuota<T extends FeedMemory>(
  memories: T[],
  followedProfileIds: Set<string>,
  currentProfileId: string | null,
  discoveryPerCycle = 5,
  followedPerCycle = 1,
) {
  if (!memories.length) return memories;

  const rotateFrom = <K,>(items: K[]) => {
    if (items.length < 2) return items;
    const start = Math.floor(Math.random() * items.length);
    if (start === 0) return items;
    return [...items.slice(start), ...items.slice(0, start)];
  };

  const selfMemories = currentProfileId
    ? memories.filter(memory => memory.profileId === currentProfileId)
    : [];
  const followedMemories = currentProfileId
    ? memories.filter(
        memory => memory.profileId !== currentProfileId && followedProfileIds.has(memory.profileId),
      )
    : memories.filter(memory => followedProfileIds.has(memory.profileId));
  const discoveryMemories = currentProfileId
    ? memories.filter(
        memory => memory.profileId !== currentProfileId && !followedProfileIds.has(memory.profileId),
      )
    : memories.filter(memory => !followedProfileIds.has(memory.profileId));

  // Always keep a few of the user's own memories at the very top.
  const topSelfCount = Math.min(3, selfMemories.length);
  const topSelf = selfMemories.slice(0, topSelfCount);
  const remainingSelf = rotateFrom(selfMemories.slice(topSelfCount));

  // Keep discovery fresh at each refresh while respecting the 5:1 ratio.
  const rotatedDiscovery = rotateFrom(discoveryMemories);
  const rotatedFollowed = rotateFrom(followedMemories);

  const result: T[] = [...topSelf];
  const consumed = new Set(result.map(item => item.id));

  let discoveryIndex = 0;
  let followedIndex = 0;
  let remainingSelfIndex = 0;
  let sinceLastSelfInsert = 0;
  const selfInsertEvery = 8;

  while (discoveryIndex < rotatedDiscovery.length || followedIndex < rotatedFollowed.length) {
    for (let i = 0; i < discoveryPerCycle && discoveryIndex < rotatedDiscovery.length; i += 1) {
      const candidate = rotatedDiscovery[discoveryIndex];
      if (!consumed.has(candidate.id)) {
        result.push(candidate);
        consumed.add(candidate.id);
        sinceLastSelfInsert += 1;
      }
      discoveryIndex += 1;
    }
    for (let i = 0; i < followedPerCycle && followedIndex < rotatedFollowed.length; i += 1) {
      const candidate = rotatedFollowed[followedIndex];
      if (!consumed.has(candidate.id)) {
        result.push(candidate);
        consumed.add(candidate.id);
        sinceLastSelfInsert += 1;
      }
      followedIndex += 1;
    }

    // As the user scrolls down, inject unseen personal memories regularly.
    if (remainingSelfIndex < remainingSelf.length && sinceLastSelfInsert >= selfInsertEvery) {
      const candidate = remainingSelf[remainingSelfIndex];
      if (!consumed.has(candidate.id)) {
        result.push(candidate);
        consumed.add(candidate.id);
      }
      remainingSelfIndex += 1;
      sinceLastSelfInsert = 0;
    }
  }

  while (remainingSelfIndex < remainingSelf.length) {
    const candidate = remainingSelf[remainingSelfIndex];
    if (!consumed.has(candidate.id)) {
      result.push(candidate);
      consumed.add(candidate.id);
    }
    remainingSelfIndex += 1;
  }

  for (const memory of memories) {
    if (!consumed.has(memory.id)) {
      result.push(memory);
      consumed.add(memory.id);
    }
  }

  return result;
}

function prioritizeOwnSidebarMatches<T extends FeedMemory & Parameters<typeof matchesSidebarSelections>[0]>(
  memories: T[],
  currentProfileId: string | null,
  filters: { teams: string[]; stadiums: string[] },
) {
  const hasSidebarFilters = filters.teams.length > 0 || filters.stadiums.length > 0;
  if (!currentProfileId || !hasSidebarFilters) {
    return {
      prioritized: [] as T[],
      remaining: memories,
    };
  }

  const prioritized: T[] = [];
  const remaining: T[] = [];

  for (const memory of memories) {
    if (memory.profileId === currentProfileId && matchesSidebarSelections(memory, filters)) {
      prioritized.push(memory);
    } else {
      remaining.push(memory);
    }
  }

  return { prioritized, remaining };
}

export default async function MemoriesHomePage({ searchParams }: Props) {
  const session = await auth();
  const resolvedSearchParams = await searchParams;
  const filters = parseMemoryFilters(resolvedSearchParams);
  const lang = getMemoriesLang(resolvedSearchParams);
  const t = {
    resultsFor: lang === "fr" ? "Résultats pour" : "Results for",
    shown: lang === "fr" ? "affichés" : "shown",
  };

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
  const currentUserProfilePromise = session?.user?.id
    ? prisma.profile.findUnique({
        where: { userId: session.user.id },
        select: {
          id: true,
          handle: true,
          displayName: true,
          favoriteClub: true,
          onboardingCompletedAt: true,
          user: { select: { name: true, email: true, image: true } },
          following: {
            select: { followingProfileId: true },
          },
        },
      })
    : Promise.resolve(null);
  const memoriesPromise = prisma.memory.findMany({
    where,
    orderBy: memoryOrderBy(filters.sort),
    take: 180,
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
  });
  const [currentUserProfile, memories] = await Promise.all([
    currentUserProfilePromise,
    memoriesPromise,
  ]);

  const followedProfileIds = currentUserProfile
    ? new Set(currentUserProfile.following.map(item => item.followingProfileId))
    : new Set<string>();

  const { prioritized: filterMatchedOwnMemories, remaining: feedCandidateMemories } =
    prioritizeOwnSidebarMatches(memories, currentUserProfile?.id ?? null, {
      teams: filters.teams,
      stadiums: filters.stadiums,
    });

  const rankedMemories =
    filters.sort === "recent"
      ? rankFeedMemories(feedCandidateMemories, followedProfileIds, currentUserProfile?.id ?? null)
      : feedCandidateMemories;
  const quotaMemories =
    filters.sort === "recent"
      ? applyDiscoveryQuota(rankedMemories, followedProfileIds, currentUserProfile?.id ?? null, 5, 1)
      : rankedMemories;
  const feedMemories = [...filterMatchedOwnMemories, ...quotaMemories];
  const displayMemories = feedMemories.slice(0, 60);
  const totalCount = feedMemories.length;
  const headerMemoryCount = currentUserProfile
    ? memories.filter(memory => memory.profileId === currentUserProfile.id).length
    : totalCount;

  const cards: MemoryCardModel[] = displayMemories.map(m => toMemoryCardModel(m, lang));

  return (
    <>
      <Suspense fallback={<div className="mb-14 h-24 max-w-md bg-white/[0.04] animate-pulse md:mb-16" />}>
        <FeedHeader
          memoryCount={headerMemoryCount}
          currentUser={
            currentUserProfile
              ? {
                  handle: currentUserProfile.handle,
                  displayName:
                    currentUserProfile.displayName ??
                    currentUserProfile.user.name ??
                    currentUserProfile.user.email ??
                    currentUserProfile.handle,
                  image: currentUserProfile.user.image ?? null,
                }
              : null
          }
        />
      </Suspense>
      <FavoriteClubOnboardingDialog
        lang={lang}
        open={Boolean(currentUserProfile && !currentUserProfile.onboardingCompletedAt)}
      />
      {filters.q ? (
        <p className="mb-6 font-sans text-sm text-white/50 md:mb-8 md:text-base">
          <span className="text-white/35">{t.resultsFor} </span>
          <span className="text-white/80">&ldquo;{filters.q}&rdquo;</span>
          <span className="mx-2 text-white/25">·</span>
          <span className="tabular-nums text-white/45">
            {displayMemories.length} {t.shown}
          </span>
        </p>
      ) : null}
      <FeedStream initialPosts={cards} lang={lang} enabled={Boolean(currentUserProfile)} />
    </>
  );
}
