"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function FavoriteClubOnboardingDialog({
  lang,
  open,
}: {
  lang: "en" | "fr";
  open: boolean;
}) {
  const router = useRouter();
  const [favoriteClub, setFavoriteClub] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const trimmedFavoriteClub = useMemo(() => favoriteClub.trim(), [favoriteClub]);

  useEffect(() => {
    if (!suggestionsOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setSuggestionsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [suggestionsOpen]);

  useEffect(() => {
    if (!open) return;
    const query = trimmedFavoriteClub;
    if (query.length < 2) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setLoadingSuggestions(true);
      fetch(`/api/clubs?q=${encodeURIComponent(query)}`, {
        signal: controller.signal,
        cache: "no-store",
      })
        .then(async response => {
          const data = (await response.json().catch(() => ({}))) as { clubs?: unknown };
          if (!response.ok) return;
          const clubs = Array.isArray(data.clubs)
            ? data.clubs.filter((value): value is string => typeof value === "string")
            : [];
          setSuggestions(clubs);
          setSuggestionsOpen(true);
        })
        .catch(error => {
          if ((error as Error).name === "AbortError") return;
        })
        .finally(() => setLoadingSuggestions(false));
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [open, trimmedFavoriteClub]);

  const t = {
    title: lang === "fr" ? "Bienvenue sur L'Aiguille" : "Welcome to L'Aiguille",
    body:
      lang === "fr"
        ? "Quel est ton club favori ?"
        : "What is your favorite club?",
    placeholder: lang === "fr" ? "Ex. FC Barcelona" : "e.g. FC Barcelona",
    save: lang === "fr" ? "Enregistrer" : "Save",
    saving: lang === "fr" ? "Enregistrement..." : "Saving...",
    required: lang === "fr" ? "Merci de renseigner un club." : "Please enter a club.",
    noSuggestions:
      lang === "fr" ? "Aucun club trouvé pour cette saisie." : "No clubs found for this input.",
    loadingSuggestions:
      lang === "fr" ? "Recherche des clubs..." : "Searching clubs...",
    genericError:
      lang === "fr" ? "Impossible d'enregistrer ce club." : "Could not save this club.",
  };

  if (!open || completed) return null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = favoriteClub.trim();
    if (!value) {
      setError(t.required);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/profile/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ favoriteClub: value }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? t.genericError);
        return;
      }
      setCompleted(true);
      router.refresh();
    } catch {
      setError(t.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center bg-[color:rgba(12,20,14,0.42)] p-4 backdrop-blur-xl">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(34,52,41,0.985)_0%,rgba(18,28,22,0.992)_100%)] p-6 text-white shadow-[0_32px_90px_-30px_rgba(0,0,0,0.72)]"
      >
        <h2 className="font-ticker text-[1.35rem] font-bold leading-[0.95] tracking-tight text-white">
          {t.title}
        </h2>
        <p className="mt-2 text-sm text-white/70">{t.body}</p>
        <form className="mt-5 space-y-3" onSubmit={onSubmit}>
          <div ref={wrapperRef} className="relative">
            <input
              type="text"
              value={favoriteClub}
              onChange={event => {
                setFavoriteClub(event.target.value);
                setSuggestionsOpen(true);
              }}
              onFocus={() => setSuggestionsOpen(true)}
              placeholder={t.placeholder}
              className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/35"
            />
            {suggestionsOpen && (loadingSuggestions || trimmedFavoriteClub.length >= 2) ? (
              <div className="absolute z-20 mt-2 max-h-56 w-full overflow-y-auto rounded-xl border border-white/12 bg-[color:rgba(17,29,22,0.96)] p-1 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.55)] backdrop-blur-xl">
                {loadingSuggestions ? (
                  <p className="px-3 py-2 text-xs text-white/55">{t.loadingSuggestions}</p>
                ) : suggestions.length > 0 ? (
                  suggestions.map(club => (
                    <button
                      key={club}
                      type="button"
                      onClick={() => {
                        setFavoriteClub(club);
                        setSuggestionsOpen(false);
                      }}
                      className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-white/85 transition-colors hover:bg-white/[0.06] hover:text-white"
                    >
                      {club}
                    </button>
                  ))
                ) : (
                  <p className="px-3 py-2 text-xs text-white/55">{t.noSuggestions}</p>
                )}
              </div>
            ) : null}
          </div>
          {error ? <p className="text-xs text-red-200/90">{error}</p> : null}
          <button
            type="submit"
            disabled={submitting}
            className="rounded-2xl bg-white px-5 py-2.5 text-sm font-semibold text-[#1b3022] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t.saving : t.save}
          </button>
        </form>
      </div>
    </div>
  );
}
