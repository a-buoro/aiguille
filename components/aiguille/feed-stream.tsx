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

  return (
    <div className="space-y-4">
      <MemoryMasonry memories={visiblePosts.map(item => ({ ...item, lang }))} />
      <div ref={sentinelRef} className="h-8" aria-hidden />
      {enabled && (isLoading || isFetching) ? (
        <p className="text-center text-xs uppercase tracking-[0.2em] text-white/45">Loading...</p>
      ) : null}
      {enabled && error ? (
        <p className="text-center text-xs uppercase tracking-[0.2em] text-red-200/80">
          Feed refresh unavailable
        </p>
      ) : null}
      {enabled && !hasNextPage && visiblePosts.length > 0 ? (
        <p className="text-center text-xs uppercase tracking-[0.2em] text-white/35">End of feed</p>
      ) : null}
    </div>
  );
}
