"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Counts from the last value (starts at 0) up/down to `target`. */
function useCountUp(target: number) {
  const [displayed, setDisplayed] = useState(0);
  const reducedMotion = usePrefersReducedMotion();
  const rafRef = useRef<number | null>(null);
  const fromRef = useRef(0);

  useEffect(() => {
    if (reducedMotion) {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      setDisplayed(target);
      fromRef.current = target;
      return;
    }

    const from = fromRef.current;
    if (from === target) return;

    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);

    const durationMs = Math.min(1400, 400 + Math.abs(target - from) * 14);
    const delta = target - from;
    const t0 = performance.now();

    function easeOutCubic(t: number) {
      return 1 - (1 - t) ** 3;
    }

    function frame(now: number) {
      const elapsed = now - t0;
      const t = Math.min(1, elapsed / durationMs);
      const next = from + Math.round(easeOutCubic(t) * delta);
      setDisplayed(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        rafRef.current = null;
        fromRef.current = target;
        setDisplayed(target);
      }
    }

    rafRef.current = requestAnimationFrame(frame);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [target, reducedMotion]);

  return displayed;
}

export function FeedHeader({ memoryCount }: { memoryCount: number }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [searchOpen, setSearchOpen] = useState(() => Boolean(searchParams.get("q")?.trim()));
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const countShown = useCountUp(memoryCount);

  useEffect(() => {
    const param = searchParams.get("q") ?? "";
    setQ(param);
    if (param.trim()) setSearchOpen(true);
  }, [searchParams]);

  useEffect(() => {
    if (!searchOpen) return;
    function onDoc(e: MouseEvent) {
      if (wrapRef.current?.contains(e.target as Node)) return;
      setSearchOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  const apply = useCallback(() => {
    const next = new URLSearchParams(searchParams.toString());
    const trimmed = q.trim();
    if (trimmed) next.set("q", trimmed);
    else next.delete("q");
    const s = next.toString();
    router.push(s ? `/memories?${s}` : "/memories");
  }, [q, router, searchParams]);

  return (
    <header className="mb-12 flex flex-col gap-6 md:mb-16 lg:mb-20 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
      <div
        ref={wrapRef}
        className="flex min-w-0 flex-1 items-center gap-0 sm:max-w-[min(100%,24rem)]"
      >
        <div
          className={`overflow-hidden transition-[max-width,opacity] duration-300 ease-out motion-reduce:transition-none ${
            searchOpen ? "max-w-[min(20rem,calc(100vw-6rem))] opacity-100" : "max-w-0 opacity-0"
          }`}
        >
          <form
            className="flex items-end gap-2 pr-2 sm:pr-3"
            onSubmit={e => {
              e.preventDefault();
              apply();
            }}
          >
            <label htmlFor="feed-search" className="sr-only">
              Search memories
            </label>
            <input
              ref={inputRef}
              id="feed-search"
              type="search"
              value={q}
              onChange={e => setQ(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  setSearchOpen(false);
                }
              }}
              placeholder="Search…"
              className="w-[min(20rem,calc(100vw-6rem))] border-0 border-b border-white/25 bg-transparent pb-1.5 font-sans text-sm text-white placeholder:text-white/35 transition-[border-color] duration-200 focus:border-white/60 focus:outline-none"
            />
            <button
              type="submit"
              className="mb-0.5 shrink-0 font-ticker text-[9px] font-semibold uppercase tracking-[0.2em] text-white/50 transition-colors hover:text-white/90"
            >
              Go
            </button>
          </form>
        </div>
        <button
          type="button"
          aria-expanded={searchOpen}
          aria-controls="feed-search"
          aria-label={searchOpen ? "Close search" : "Open search"}
          onClick={() => setSearchOpen(v => !v)}
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-white/55 transition-[color,background-color] duration-200 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
        >
          <Search className="size-[1.15rem] stroke-[1.75]" aria-hidden />
        </button>
      </div>

      <div className="shrink-0 self-end text-right sm:self-start">
        <h1 className="font-ticker text-[1.25rem] font-bold leading-[0.95] tracking-tight text-white sm:text-[1.35rem] md:text-[1.5rem]">
          Memories
        </h1>
        <p
          className="mt-2 font-ticker text-[11px] font-medium uppercase tracking-[0.18em] text-white/50 md:text-xs"
          aria-live="polite"
        >
          <span className="tabular-nums text-white/75">{countShown}</span>
          <span className="mx-1.5 text-white/25">·</span>
          <span>memories saved</span>
        </p>
      </div>
    </header>
  );
}
