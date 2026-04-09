"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export function FeedHeader({ memoryCount }: { memoryCount: number }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");

  useEffect(() => {
    setQ(searchParams.get("q") ?? "");
  }, [searchParams]);

  const apply = useCallback(() => {
    const next = new URLSearchParams(searchParams.toString());
    const trimmed = q.trim();
    if (trimmed) next.set("q", trimmed);
    else next.delete("q");
    const s = next.toString();
    router.push(s ? `/memories?${s}` : "/memories");
  }, [q, router, searchParams]);

  return (
    <header className="mb-12 md:mb-16 lg:mb-20">
      <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(2.75rem,8vw,5.5rem)] font-semibold leading-[0.95] tracking-tight text-white">
            Memories
          </h1>
          <p className="mt-3 font-sans text-sm text-white/45 md:text-base">
            <span className="tabular-nums text-white/70">{memoryCount}</span>
            <span className="mx-2 text-white/25">·</span>
            <span className="text-white/50">in the archive</span>
          </p>
        </div>
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4"
          onSubmit={e => {
            e.preventDefault();
            apply();
          }}
        >
          <div className="flex flex-col gap-2">
            <label
              htmlFor="feed-search"
              className="font-ticker text-[10px] font-semibold uppercase tracking-[0.32em] text-white/40"
            >
              Search
            </label>
            <input
              id="feed-search"
              type="search"
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Team, venue, words…"
              className="w-full min-w-[min(100%,18rem)] border-0 border-b border-white/20 bg-transparent pb-2.5 font-sans text-base text-white placeholder:text-white/30 transition-[border-color] duration-200 focus:border-white/55 focus:outline-none md:text-lg md:pb-3"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 self-start sm:self-auto font-ticker text-[10px] font-semibold uppercase tracking-[0.24em] text-white/55 transition-colors duration-200 hover:text-white"
          >
            Go
          </button>
        </form>
      </div>
    </header>
  );
}
