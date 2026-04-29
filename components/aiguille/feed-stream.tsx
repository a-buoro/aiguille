"use client";

import { useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";

import { useFeed } from "@/hooks/useFeed";

import { MemoryMasonry } from "./memory-masonry";
import type { MemoryCardModel } from "./memory-types";

export function FeedStream({
  initialPosts,
  lang,
}: {
  initialPosts: MemoryCardModel[];
  lang: "fr" | "en";
}) {
  const sp = useSearchParams();
  const params = useMemo(() => new URLSearchParams(sp.toString()), [sp]);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const { posts, hasNextPage, isFetching, isLoading, fetchNextPage, refresh } = useFeed({
    queryParams: params,
    eventId: sp.get("eventId") ?? undefined,
    userId: sp.get("userId") ?? undefined,
    limit: 20,
  });

  useEffect(() => {
    refresh();
  }, [refresh, params]);

  useEffect(() => {
    if (!sentinelRef.current || !hasNextPage) return;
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
  }, [fetchNextPage, hasNextPage]);

  const visiblePosts = posts.length ? posts : initialPosts;

  return (
    <div className="space-y-4">
      <MemoryMasonry memories={visiblePosts.map(item => ({ ...item, lang }))} />
      <div ref={sentinelRef} className="h-8" aria-hidden />
      {isLoading || isFetching ? (
        <p className="text-center text-xs uppercase tracking-[0.2em] text-white/45">Loading...</p>
      ) : null}
      {!hasNextPage && visiblePosts.length > 0 ? (
        <p className="text-center text-xs uppercase tracking-[0.2em] text-white/35">End of feed</p>
      ) : null}
    </div>
  );
}
