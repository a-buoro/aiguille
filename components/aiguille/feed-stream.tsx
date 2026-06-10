"use client";

import { useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";

import { useFeed } from "@/hooks/useFeed";

import { MemoryMasonry } from "./memory-masonry";
import type { MemoryCardModel } from "./memory-types";

export function FeedStream({
  initialPosts,
  initialHasNextPage = false,
  initialNextCursor = null,
  lang,
  enabled = true,
}: {
  initialPosts: MemoryCardModel[];
  initialHasNextPage?: boolean;
  initialNextCursor?: string | null;
  lang: "fr" | "en";
  enabled?: boolean;
}) {
  const sp = useSearchParams();
  const params = useMemo(() => new URLSearchParams(sp.toString()), [sp]);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const { posts, hasNextPage, isFetching, isLoading, error, fetchNextPage } = useFeed({
    queryParams: params,
    eventId: sp.get("eventId") ?? undefined,
    userId: sp.get("userId") ?? undefined,
    limit: 20,
    enabled,
    initialPosts,
    initialHasNextPage,
    initialNextCursor,
  });

  useEffect(() => {
    if (!enabled || !sentinelRef.current || !hasNextPage) return;
    const observer = new IntersectionObserver(
      entries => {
        const first = entries[0];
        if (first?.isIntersecting) {
          fetchNextPage();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [enabled, fetchNextPage, hasNextPage]);

  const visiblePosts = !enabled || (isLoading && posts.length === 0) ? initialPosts : posts;
  const showEmptyState =
    visiblePosts.length === 0 && !(enabled && (isLoading || isFetching));

  const hasActiveFilters =
    Boolean(sp.get("q")?.trim()) ||
    sp.getAll("team").some(v => v.trim()) ||
    sp.getAll("stadium").some(v => v.trim());

  const t = {
    emptyTitle: lang === "fr" ? "Le feed est tout neuf" : "The feed is brand new",
    emptyBody:
      lang === "fr"
        ? "Aucun souvenir pour l'instant. Sois le premier à partager un match, une photo, une émotion."
        : "No memories yet. Be the first to share a match, a photo, a feeling.",
    filteredEmptyTitle: lang === "fr" ? "Aucun résultat" : "No results",
    filteredEmptyBody:
      lang === "fr"
        ? "Aucun souvenir ne correspond à tes filtres. Essaie d'autres critères."
        : "No memories match your current filters. Try adjusting the search or filters.",
    loading: lang === "fr" ? "Chargement…" : "Loading…",
    endOfFeed: lang === "fr" ? "Fin du feed" : "End of feed",
    errorFeed: lang === "fr" ? "Mise à jour impossible" : "Feed refresh unavailable",
    retry: lang === "fr" ? "Réessayer" : "Retry",
  };

  return (
    <div className="space-y-4">
      <MemoryMasonry memories={visiblePosts.map(item => ({ ...item, lang }))} />
      {showEmptyState ? (
        <div className="mt-2 rounded-3xl border border-dashed border-white/12 bg-white/[0.02] px-6 py-10 text-center">
          <p className="font-ticker text-lg font-bold tracking-tight text-white/90">
            {hasActiveFilters ? t.filteredEmptyTitle : t.emptyTitle}
          </p>
          <p className="mx-auto mt-2 max-w-md font-sans text-sm leading-relaxed text-white/55">
            {hasActiveFilters ? t.filteredEmptyBody : t.emptyBody}
          </p>
        </div>
      ) : null}
      <div ref={sentinelRef} className="h-8" aria-hidden />
      {enabled && (isLoading || isFetching) ? (
        <p className="text-center text-xs uppercase tracking-[0.2em] text-white/45">{t.loading}</p>
      ) : null}
      {enabled && error ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-center text-xs uppercase tracking-[0.2em] text-red-200/80">
            {t.errorFeed}
          </p>
          <button
            type="button"
            onClick={() => fetchNextPage()}
            className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70 transition-colors hover:bg-white/[0.07]"
          >
            {t.retry}
          </button>
        </div>
      ) : null}
      {enabled && !hasNextPage && visiblePosts.length > 0 ? (
        <p className="text-center text-xs uppercase tracking-[0.2em] text-white/35">
          {t.endOfFeed}
        </p>
      ) : null}
    </div>
  );
}
