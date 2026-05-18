"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { MemoryCardModel } from "@/components/aiguille/memory-types";

export type FeedPost = MemoryCardModel;

type UseFeedOptions = {
  eventId?: string;
  userId?: string;
  queryParams?: URLSearchParams;
  limit?: number;
  enabled?: boolean;
  initialPosts?: FeedPost[];
  initialNextCursor?: string | null;
  initialHasNextPage?: boolean;
};

type UseFeedReturn = {
  posts: FeedPost[];
  isLoading: boolean;
  isFetching: boolean;
  error: string | null;
  hasNextPage: boolean;
  fetchNextPage: () => void;
  refresh: () => void;
};

type FeedResponse = {
  items: FeedPost[];
  nextCursor: string | null;
  hasNextPage: boolean;
};

export function useFeed(options: UseFeedOptions = {}): UseFeedReturn {
  const {
    eventId,
    userId,
    queryParams,
    limit = 20,
    enabled = true,
    initialPosts = [],
    initialNextCursor = null,
    initialHasNextPage = false,
  } = options;
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor);
  const [hasNextPage, setHasNextPage] = useState(initialHasNextPage);
  const [isLoading, setIsLoading] = useState(enabled && initialPosts.length === 0);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);
  const hydratedFromServerRef = useRef(initialPosts.length > 0);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const queryKey = useMemo(() => queryParams?.toString() ?? "", [queryParams]);

  const fetchPage = useCallback(
    async (cursor: string | null, mode: "append" | "replace") => {
      const params = new URLSearchParams(queryKey);
      params.set("limit", String(limit));
      if (eventId) params.set("eventId", eventId);
      else params.delete("eventId");
      if (userId) params.set("userId", userId);
      else params.delete("userId");
      if (cursor) params.set("cursor", cursor);
      else params.delete("cursor");

      const response = await fetch(`/api/feed?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`feed_fetch_failed_${response.status}`);
      const payload = (await response.json()) as FeedResponse;

      if (!isMountedRef.current) return;
      setPosts(prev => (mode === "append" ? [...prev, ...payload.items] : payload.items));
      setNextCursor(payload.nextCursor);
      setHasNextPage(payload.hasNextPage);
    },
    [eventId, limit, queryKey, userId],
  );

  const refresh = useCallback(() => {
    if (!enabled) {
      setIsLoading(false);
      setIsFetching(false);
      return;
    }
    setIsLoading(true);
    setIsFetching(true);
    setError(null);
    void (async () => {
      try {
        await fetchPage(null, "replace");
        void fetch("/api/feed/refresh", { method: "POST" }).catch(() => undefined);
      } catch (caught) {
        if (!isMountedRef.current) return;
        setError(caught instanceof Error ? caught.message : "feed_refresh_failed");
      } finally {
        if (!isMountedRef.current) return;
        setIsLoading(false);
        setIsFetching(false);
      }
    })();
  }, [enabled, fetchPage]);

  useEffect(() => {
    if (!enabled) {
      setPosts(initialPosts);
      setNextCursor(initialNextCursor);
      setHasNextPage(initialHasNextPage);
      setIsLoading(false);
      return;
    }

    setPosts(initialPosts);
    setNextCursor(initialNextCursor);
    setHasNextPage(initialHasNextPage);
    setError(null);
    hydratedFromServerRef.current = initialPosts.length > 0;
    setIsLoading(initialPosts.length === 0);
  }, [enabled, initialHasNextPage, initialNextCursor, initialPosts, queryKey]);

  const fetchNextPage = useCallback(() => {
    if (!enabled || !hasNextPage || isFetching || !nextCursor) return;
    setIsFetching(true);
    setError(null);
    void (async () => {
      try {
        await fetchPage(nextCursor, "append");
      } catch (caught) {
        if (!isMountedRef.current) return;
        setError(caught instanceof Error ? caught.message : "feed_fetch_failed");
      } finally {
        if (!isMountedRef.current) return;
        setIsFetching(false);
      }
    })();
  }, [enabled, fetchPage, hasNextPage, isFetching, nextCursor]);

  useEffect(() => {
    if (!enabled) return;
    if (hydratedFromServerRef.current) {
      hydratedFromServerRef.current = false;
      return;
    }
    refresh();
  }, [enabled, refresh, queryKey]);

  return {
    posts,
    isLoading,
    isFetching,
    error,
    hasNextPage,
    fetchNextPage,
    refresh,
  };
}
