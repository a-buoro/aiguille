"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

type MatchRow = {
  id: string;
  competition: "LIGUE_1" | "CHAMPIONS_LEAGUE";
  seasonLabel: string;
  playAt: string;
  team1Name: string;
  team2Name: string;
  score1: number | null;
  score2: number | null;
  roundTitle: string | null;
};

function competitionLabel(c: MatchRow["competition"]) {
  return c === "LIGUE_1" ? "Ligue 1" : "Champions League";
}

function formatKickoff(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function scoreLine(m: MatchRow) {
  if (m.score1 == null || m.score2 == null) return "vs";
  return `${m.score1}–${m.score2}`;
}

const RATING_OPTIONS = [
  0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5,
] as const;

export function NewMemoryForm() {
  const router = useRouter();
  const [seasons, setSeasons] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [competition, setCompetition] = useState<string>("");
  const [season, setSeason] = useState<string>("");
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<MatchRow | null>(null);
  const [rating, setRating] = useState<string>("4");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 320);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    fetch("/api/seasons")
      .then(async r => {
        const d = (await r.json()) as { seasons?: unknown; error?: string };
        if (r.status === 503 && d.error === "database_not_configured") return;
        if (Array.isArray(d.seasons)) setSeasons(d.seasons as string[]);
      })
      .catch(() => {});
  }, []);

  const searchUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set("q", debouncedQ);
    if (competition) params.set("competition", competition);
    if (season) params.set("season", season);
    params.set("limit", "30");
    return `/api/matches?${params.toString()}`;
  }, [debouncedQ, competition, season]);

  const runSearch = useCallback(async () => {
    if (debouncedQ.length < 2) {
      setMatches([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(searchUrl);
      const data = (await res.json()) as {
        matches?: unknown;
        error?: string;
      };
      if (res.status === 503 && data.error === "database_not_configured") {
        setMatches([]);
        setError("Database is not configured.");
        return;
      }
      setMatches(Array.isArray(data.matches) ? (data.matches as MatchRow[]) : []);
    } catch {
      setMatches([]);
      setError("Search failed.");
    } finally {
      setLoading(false);
    }
  }, [searchUrl, debouncedQ.length]);

  useEffect(() => {
    void runSearch();
  }, [runSearch]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!selected) {
      setError("Choose a match from the list.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matchId: selected.id,
          rating: Number.parseFloat(rating),
          description,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          typeof data.error === "string" ? data.error : "Could not save.",
        );
        return;
      }
      if (data.id) {
        router.push(`/memories/${data.id}`);
        return;
      }
      setError("Unexpected response.");
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  const field =
    "rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/35";
  const labelMuted = "text-[10px] uppercase tracking-[0.2em] text-white/45";

  return (
    <div className="space-y-8 text-sm max-w-xl">
      <header className="space-y-2">
        <p className={labelMuted}>Create</p>
        <h1 className="font-display text-3xl text-white">New memory</h1>
        <p className="text-white/65 leading-relaxed">
          Find the fixture, rate the day, and write what you remember.
        </p>
      </header>

      <section className="space-y-3" aria-labelledby="pick-match">
        <h2 id="pick-match" className={labelMuted}>
          1. Match
        </h2>
        <div className="flex flex-wrap gap-2">
          <label className="flex flex-col gap-1 text-xs text-white/55">
            Competition
            <select
              value={competition}
              onChange={e => setCompetition(e.target.value)}
              className={`${field} pr-8 bg-[#1b3022]`}
            >
              <option value="">Any</option>
              <option value="LIGUE_1">Ligue 1</option>
              <option value="CHAMPIONS_LEAGUE">Champions League</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-white/55">
            Season
            <select
              value={season}
              onChange={e => setSeason(e.target.value)}
              className={`${field} min-w-[7rem] pr-8 bg-[#1b3022]`}
            >
              <option value="">Any</option>
              {seasons.map(s => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block space-y-1">
          <span className={labelMuted}>
            Search teams (min. 2 characters)
          </span>
          <input
            type="search"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="e.g. Paris, Marseille, Bayern"
            className={`w-full max-w-md ${field}`}
          />
        </label>

        {loading ? (
          <p className="text-xs text-white/45">Searching…</p>
        ) : debouncedQ.length >= 2 && matches.length === 0 ? (
          <p className="text-xs text-white/45">No matches in the database.</p>
        ) : null}

        <ul className="space-y-1 max-h-64 overflow-y-auto pr-1">
          {matches.map(m => {
            const active = selected?.id === m.id;
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => setSelected(m)}
                  className={`w-full text-left rounded-xl border px-3 py-2 transition-colors ${
                    active
                      ? "border-white/50 bg-white/15"
                      : "border-white/15 hover:bg-white/5"
                  }`}
                >
                  <div className="font-medium text-white">
                    {m.team1Name}{" "}
                    <span className="text-white/50 font-normal">
                      {scoreLine(m)}
                    </span>{" "}
                    {m.team2Name}
                  </div>
                  <div className="text-xs text-white/45 mt-0.5">
                    {formatKickoff(m.playAt)} · {competitionLabel(m.competition)}{" "}
                    · {m.seasonLabel}
                    {m.roundTitle ? ` · ${m.roundTitle}` : ""}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <form onSubmit={onSubmit} className="space-y-6">
        <section className="space-y-2" aria-labelledby="rate">
          <h2 id="rate" className={labelMuted}>
            2. Rate the day
          </h2>
          <label className="flex flex-col gap-1 text-xs text-white/55 max-w-xs">
            Stars (half-steps like Letterboxd)
            <select
              value={rating}
              onChange={e => setRating(e.target.value)}
              className={`${field} pr-8 bg-[#1b3022]`}
            >
              {RATING_OPTIONS.map(r => (
                <option key={r} value={String(r)}>
                  {r} / 5
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="space-y-2" aria-labelledby="write">
          <h2 id="write" className={labelMuted}>
            3. What happened?
          </h2>
          <textarea
            required
            rows={6}
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Atmosphere, goals, who you went with…"
            className={`w-full resize-y min-h-[8rem] ${field}`}
          />
        </section>

        {error ? (
          <p className="text-xs text-red-300" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting || !selected}
          className="rounded-xl bg-white text-[#1b3022] px-5 py-2.5 text-sm font-semibold disabled:opacity-40 hover:bg-white/90 transition-colors"
        >
          {submitting ? "Saving…" : "Publish memory"}
        </button>
      </form>
    </div>
  );
}
