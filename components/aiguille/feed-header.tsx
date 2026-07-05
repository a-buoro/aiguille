"use client";

import Link from "next/link";
import { ChevronDown, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { ProfileAvatar } from "@/components/aiguille/profile-avatar";

import { NotificationBell } from "./notification-bell";
import { SidebarAuth } from "./sidebar-auth";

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

type CurrentUserSummary = {
  handle: string;
  displayName: string;
  image: string | null;
};

function buildHref(path: string, searchParams: URLSearchParams, key: string, value: string): string {
  const next = new URLSearchParams(searchParams.toString());
  if (value) next.set(key, value);
  else next.delete(key);
  const s = next.toString();
  return s ? `${path}?${s}` : path;
}

export function FeedHeader({
  memoryCount,
  currentUser,
}: {
  memoryCount: number;
  currentUser?: CurrentUserSummary | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const path = pathname?.startsWith("/memories") ? pathname : "/memories";
  const params = new URLSearchParams(searchParams.toString());
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [searchOpen, setSearchOpen] = useState(() => Boolean(searchParams.get("q")?.trim()));
  const [langOpen, setLangOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const countShown = useCountUp(memoryCount);
  const countLabel = String(countShown).padStart(2, "0");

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
    if (!langOpen) return;
    function onDoc(e: MouseEvent) {
      if (langRef.current?.contains(e.target as Node)) return;
      setLangOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [langOpen]);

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

  const t = {
    searchLabel: lang === "fr" ? "Rechercher des souvenirs" : "Search memories",
    placeholder: lang === "fr" ? "Rechercher…" : "Search…",
    go: lang === "fr" ? "Aller" : "Go",
    closeSearch: lang === "fr" ? "Fermer la recherche" : "Close search",
    openSearch: lang === "fr" ? "Ouvrir la recherche" : "Open search",
    title: lang === "fr" ? "Souvenirs" : "Memories",
    saved: lang === "fr" ? "souvenirs enregistrés" : "memories saved",
    about: lang === "fr" ? "A propos" : "About",
    yourProfile: lang === "fr" ? "Votre profil" : "Your profile",
  };
  const otherLang = lang === "fr" ? "en" : "fr";
  const otherLangLabel = otherLang.toUpperCase();
  const profileHref = currentUser
    ? lang === "fr"
      ? `/profiles/${currentUser.handle}?lang=fr`
      : `/profiles/${currentUser.handle}`
    : null;

  return (
    <header className="mb-8 flex flex-col gap-5 md:mb-16 md:flex-row md:items-start md:justify-between md:gap-8 lg:mb-20">
      <div className="min-w-0 flex-1 space-y-3">
        <div
          ref={wrapRef}
          className="flex w-full min-w-0 items-start gap-0 pt-[1px] sm:max-w-[min(100%,24rem)]"
        >
          <div
            className={`overflow-hidden transition-[max-width,opacity] duration-300 ease-out motion-reduce:transition-none ${
              searchOpen ? "max-w-[calc(100%-2.5rem)] opacity-100 sm:max-w-[min(20rem,calc(100vw-6rem))]" : "max-w-0 opacity-0"
            }`}
          >
            <form
              className="flex min-h-8 min-w-0 items-center gap-2 pr-2 sm:pr-3"
              onSubmit={e => {
                e.preventDefault();
                apply();
              }}
            >
              <label htmlFor="feed-search" className="sr-only">
                {t.searchLabel}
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
                placeholder={t.placeholder}
                className="w-[calc(100vw-6.5rem)] max-w-full border-0 bg-transparent font-sans text-sm text-white placeholder:text-white/35 focus:outline-none sm:w-[min(20rem,calc(100vw-6rem))]"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1 font-ticker text-[9px] font-semibold uppercase tracking-[0.2em] text-white/60 transition-colors hover:border-white/20 hover:bg-white/[0.09] hover:text-white/90"
              >
                {t.go}
              </button>
            </form>
          </div>
          <button
            type="button"
            aria-expanded={searchOpen}
            aria-controls="feed-search"
            aria-label={searchOpen ? t.closeSearch : t.openSearch}
            onClick={() => setSearchOpen(v => !v)}
            className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-white/55 transition-[color,background-color] duration-200 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
          >
            <Search className="size-[1.15rem] stroke-[1.75]" aria-hidden />
          </button>
        </div>

        <div className="space-y-2">
          <h1 className="font-ticker text-[1.25rem] font-bold leading-[0.95] tracking-tight text-white sm:text-[1.35rem] md:text-[1.5rem]">
            {t.title}
          </h1>
          {currentUser ? (
            <p
              className="font-ticker text-[11px] font-medium uppercase tracking-[0.18em] text-white/50 md:text-xs"
              aria-live="polite"
            >
              <span className="inline-block min-w-[2ch] tabular-nums text-white/75">{countLabel}</span>
              <span className="mx-1.5 text-white/25">·</span>
              <span>{t.saved}</span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="shrink-0 self-start text-left md:text-right">
        <div className="flex flex-col items-start gap-3 md:items-end">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/10 pb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/58 sm:justify-end md:gap-x-5 md:tracking-[0.2em]">
            <div ref={langRef} className="relative">
              <button
                type="button"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-white/95 transition-colors hover:border-white/18 hover:bg-white/[0.06]"
                aria-haspopup="menu"
                aria-expanded={langOpen}
                aria-label={`Language: ${lang.toUpperCase()}`}
                onClick={() => setLangOpen(v => !v)}
              >
                <span>{lang.toUpperCase()}</span>
                <ChevronDown
                  className={`h-3 w-3 text-white/45 transition-transform duration-200 ${langOpen ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>
              {langOpen ? (
                <div className="absolute left-0 top-full z-30 min-w-[4.5rem] pt-1.5 sm:left-auto sm:right-0">
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-[#173023]/98 p-1 text-left shadow-xl shadow-black/25 backdrop-blur-md">
                    <Link
                      href={buildHref(path, params, "lang", otherLang)}
                      className="block rounded-lg px-3 py-2 text-white/78 transition-colors active:bg-white/[0.08] hover:bg-white/[0.06] hover:text-white"
                      role="menuitem"
                      onClick={() => setLangOpen(false)}
                    >
                      {otherLangLabel}
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
            <Link
              href={buildHref("/memories/about", params, "lang", lang)}
              className="transition-colors hover:text-white/90"
            >
              {t.about}
            </Link>
            <span className="text-white/25" aria-hidden>
              ·
            </span>
            <SidebarAuth />
          </div>

          <div className="flex flex-wrap items-center gap-2 md:justify-end">
            {currentUser ? <NotificationBell /> : null}
            {currentUser && profileHref ? (
              <Link
                href={profileHref}
                className="inline-flex h-10 max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-white/78 transition-colors hover:border-white/14 hover:bg-white/[0.05] hover:text-white"
              >
                <ProfileAvatar
                  displayName={currentUser.displayName}
                  handle={currentUser.handle}
                  imageUrl={currentUser.image}
                  className="h-6 w-6 text-[10px]"
                />
                <span className="min-w-0 truncate font-ticker text-[10px] font-semibold uppercase tracking-[0.18em]">
                  {currentUser.displayName}
                </span>
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
