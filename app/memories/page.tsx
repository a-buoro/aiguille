import { Suspense } from "react";

import { auth } from "@/auth";
import { FavoriteClubOnboardingDialog } from "@/components/aiguille/favorite-club-onboarding-dialog";
import { FeedStream } from "@/components/aiguille/feed-stream";
import { FeedHeader } from "@/components/aiguille/feed-header";
import { LocalSetupHint } from "@/components/aiguille/local-setup-hint";
import { MemoryMasonry } from "@/components/aiguille/memory-masonry";
import type { MemoryCardModel } from "@/components/aiguille/memory-types";
import { getFeedPage } from "@/lib/feed/query";
import { getMemoriesLang } from "@/lib/memories/lang";
import { toMemoryCardModel, type MemoryCardSource } from "@/lib/memories/presentation";
import { buildMemoryWhere, parseMemoryFilters } from "@/lib/memories/filters";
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

  const currentUserProfilePromise = session?.user?.id
    ? prisma.profile.findUnique({
        where: { userId: session.user.id },
        select: {
          id: true,
          handle: true,
          displayName: true,
          favoriteClub: true,
          onboardingCompletedAt: true,
          user: { select: { id: true, name: true, image: true } },
          following: {
            select: { followingProfileId: true },
          },
        },
      })
    : Promise.resolve(null);
  const currentUserProfile = await currentUserProfilePromise;

  const initialFeed = currentUserProfile
    ? await getFeedPage({
        filters,
        viewerUserId: currentUserProfile.user.id,
        limit: 20,
      })
    : null;
  const memories: MemoryCardSource[] = currentUserProfile
    ? initialFeed?.items ?? []
    : await prisma.memory.findMany({
        where: buildMemoryWhere(filters),
        orderBy: { createdAt: "desc" },
        take: 24,
        include: {
          match: true,
          _count: { select: { comments: true } },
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
  const totalCount = memories.length;
  const headerMemoryCount = totalCount;

  const cards: MemoryCardModel[] = memories.map(m => toMemoryCardModel(m, lang));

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
            {cards.length} {t.shown}
          </span>
        </p>
      ) : null}
      <FeedStream
        initialPosts={cards}
        initialHasNextPage={initialFeed?.hasNextPage ?? false}
        initialNextCursor={initialFeed?.nextCursor ?? null}
        lang={lang}
        enabled={Boolean(currentUserProfile)}
      />
    </>
  );
}
