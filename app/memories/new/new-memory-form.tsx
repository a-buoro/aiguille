"use client";

import { ChevronDown, Star, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { usePhotoUpload } from "@/hooks/usePhotoUpload";
import { cn } from "@/lib/utils";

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

type EventCategory = "gameday" | "stadium_tour" | "fitness";
type CompetitionValue = "" | MatchRow["competition"];
type TeamCompetitionSummary = {
  scopeKey: string | null;
  competitions: MatchRow["competition"][] | null;
};

const EVENT_CATEGORY_OPTIONS: Array<{
  value: EventCategory;
  label: string;
}> = [
  { value: "stadium_tour", label: "Stadium tour" },
  { value: "gameday", label: "GameDay" },
  { value: "fitness", label: "Fitness event" },
];

const DRAFT_KEY = "aiguille-memory-draft-v1";

const STAR_RATING_OPTIONS = [1, 2, 3, 4, 5] as const;
const GLOBAL_COMPETITION_SCOPE_KEY = "__global__";

const MONTH_INDEX = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const FEED_PREVIEW_CARDS = [
  {
    className: "sm:col-span-2 sm:row-span-2",
    tone: "from-[#385844] via-[#22362a] to-[#101914]",
    title: "Paris 3–1 Marseille",
    meta: "APR. 2025",
    body: "Late winner. Floodlights. The whole end bouncing together.",
  },
  {
    className: "sm:col-span-1 sm:row-span-1",
    tone: "from-[#4b6152] via-[#2d4336] to-[#121b16]",
    title: "Lille 2–0 Lens",
    meta: "FEB. 2025",
    body: "Cold night, huge noise, warm scarves everywhere.",
  },
  {
    className: "sm:col-span-1 sm:row-span-1",
    tone: "from-[#5b6b5f] via-[#39483c] to-[#172018]",
    title: "Inter 1–1 PSG",
    meta: "NOV. 2024",
    body: "A tense draw that still felt cinematic.",
  },
  {
    className: "sm:col-span-2 sm:row-span-1",
    tone: "from-[#314f3f] via-[#1f3127] to-[#0d1511]",
    title: "Munich 4–2 Dortmund",
    meta: "MAR. 2025",
    body: "Big moments, quick transitions, endless chants behind the goal.",
  },
  {
    className: "sm:col-span-1 sm:row-span-2",
    tone: "from-[#43594a] via-[#29392f] to-[#111915]",
    title: "Rome 2–1 Milan",
    meta: "JAN. 2025",
    body: "One of those nights where every tackle felt louder.",
  },
  {
    className: "sm:col-span-2 sm:row-span-1",
    tone: "from-[#51675a] via-[#304238] to-[#121915]",
    title: "Barcelona 3–2 Atletico",
    meta: "MAY. 2025",
    body: "Open roof, late twist, the kind of ending people replay for years.",
  },
] as const;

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

function shortGameLabel(m: MatchRow) {
  const a = m.team1Name.slice(0, 4);
  const b = m.team2Name.slice(0, 4);
  return `${a}. vs ${b}. · ${competitionLabel(m.competition)}`;
}

function categoryTitle(category: EventCategory) {
  if (category === "stadium_tour") return "Stadium tour details";
  if (category === "fitness") return "Fitness event details";
  return "GameDay details";
}

function parseCompetitionValue(value: string): CompetitionValue {
  return value === "LIGUE_1" || value === "CHAMPIONS_LEAGUE" ? value : "";
}

function normalizeStarRating(value: string) {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) return "4";
  return String(Math.min(5, Math.max(1, Math.round(parsed))));
}

function normalizeTeamSearch(value: string) {
  return value.trim().toLowerCase();
}

function isPhotoUploadBusy(status: string) {
  return (
    status === "compressing" ||
    status === "uploading" ||
    status === "processing"
  );
}

function buildCompetitionScopeKey(teamQuery: string) {
  const normalizedTeam = normalizeTeamSearch(teamQuery);
  if (normalizedTeam.length < 2) return null;
  return normalizedTeam;
}

type DraftPayload = {
  v: 1;
  category: EventCategory;
  season: string;
  competition: string;
  q: string;
  monthIndex: number | null;
  selected: MatchRow | null;
  rating: string;
  description: string;
};

export function NewMemoryForm() {
  const router = useRouter();
  const fileInputs = useRef<(HTMLInputElement | null)[]>([]);
  const gamePanelRef = useRef<HTMLDivElement>(null);
  const photoUpload0 = usePhotoUpload();
  const photoUpload1 = usePhotoUpload();
  const photoUpload2 = usePhotoUpload();
  const photoUpload3 = usePhotoUpload();
  const photoUploads = [photoUpload0, photoUpload1, photoUpload2, photoUpload3] as const;

  const [category, setCategory] = useState<EventCategory>("gameday");
  const [seasons, setSeasons] = useState<string[]>([]);
  const [availableTeams, setAvailableTeams] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [competition, setCompetition] = useState<CompetitionValue>("");
  const [autoCompetitionScopeKey, setAutoCompetitionScopeKey] = useState<string | null>(
    null,
  );
  const [manualCompetitionScopeKey, setManualCompetitionScopeKey] = useState<
    string | null
  >(null);
  const [teamCompetitionSummary, setTeamCompetitionSummary] =
    useState<TeamCompetitionSummary>({
      scopeKey: null,
      competitions: null,
    });
  const [season, setSeason] = useState<string>("");
  const [monthIndex, setMonthIndex] = useState<number | null>(null);
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<MatchRow | null>(null);
  const [gameOpen, setGameOpen] = useState(false);
  const [rating, setRating] = useState<string>("4");
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);

  const draftRestored = useRef(false);

  const competitionScopeKey = buildCompetitionScopeKey(debouncedQ);
  const manualCompetitionActive =
    category === "gameday" &&
    (manualCompetitionScopeKey === GLOBAL_COMPETITION_SCOPE_KEY
      ? competitionScopeKey === null
      : manualCompetitionScopeKey === competitionScopeKey);
  const autoCompetitionActive =
    category === "gameday" && autoCompetitionScopeKey === competitionScopeKey;
  const effectiveCompetition =
    competition && (manualCompetitionActive || autoCompetitionActive)
      ? competition
      : "";
  const syncedCompetitionsForTeam =
    competitionScopeKey && teamCompetitionSummary.scopeKey === competitionScopeKey
      ? teamCompetitionSummary.competitions
      : null;
  const teamHasLigue1History =
    syncedCompetitionsForTeam?.includes("LIGUE_1") ?? false;
  const teamHasChampionsLeagueHistory =
    syncedCompetitionsForTeam?.includes("CHAMPIONS_LEAGUE") ?? false;
  const championsLeagueDisabled =
    category === "gameday" &&
    competitionScopeKey !== null &&
    syncedCompetitionsForTeam !== null &&
    teamHasLigue1History &&
    !teamHasChampionsLeagueHistory;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 320);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (effectiveCompetition) params.set("competition", effectiveCompetition);
    const url = params.size > 0 ? `/api/seasons?${params.toString()}` : "/api/seasons";

    fetch(url)
      .then(async r => {
        const d = (await r.json()) as { seasons?: unknown; error?: string };
        if (r.status === 503 && d.error === "database_not_configured") return;
        if (Array.isArray(d.seasons)) setSeasons(d.seasons as string[]);
      })
      .catch(() => {});
  }, [effectiveCompetition]);

  useEffect(() => {
    if (draftRestored.current) return;
    draftRestored.current = true;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as DraftPayload;
      if (d?.v !== 1) return;
      const restoredCompetition = parseCompetitionValue(d.competition ?? "");
      setCategory(d.category ?? "gameday");
      setSeason(d.season ?? "");
      setCompetition(restoredCompetition);
      if (restoredCompetition) {
        setManualCompetitionScopeKey(
          buildCompetitionScopeKey(d.q ?? "") ?? GLOBAL_COMPETITION_SCOPE_KEY,
        );
      }
      setQ(d.q ?? "");
      setDebouncedQ(d.q ?? "");
      setMonthIndex(
        typeof d.monthIndex === "number" || d.monthIndex === null
          ? d.monthIndex
          : null,
      );
      setSelected(d.selected ?? null);
      setRating(normalizeStarRating(d.rating ?? "4"));
      setDescription(d.description ?? "");
    } catch {
      /* ignore */
    }
  }, []);

  const searchUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedQ.length >= 2) {
      params.set("q", debouncedQ);
    }
    if (effectiveCompetition) params.set("competition", effectiveCompetition);
    if (season) params.set("season", season);
    params.set("mode", "browse");
    params.set("limit", "40");
    return `/api/matches?${params.toString()}`;
  }, [debouncedQ, effectiveCompetition, season]);

  const runSearch = useCallback(async () => {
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
      const nextMatches = Array.isArray(data.matches) ? (data.matches as MatchRow[]) : [];
      setMatches(nextMatches);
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

  useEffect(() => {
    if (category !== "gameday") {
      if (teamCompetitionSummary.scopeKey !== null) {
        setTeamCompetitionSummary({ scopeKey: null, competitions: null });
      }
      if (autoCompetitionScopeKey !== null) {
        setAutoCompetitionScopeKey(null);
        setCompetition("");
      }
      return;
    }

    if (!competitionScopeKey) {
      if (teamCompetitionSummary.scopeKey !== null) {
        setTeamCompetitionSummary({ scopeKey: null, competitions: null });
      }
      if (autoCompetitionScopeKey !== null) {
        setAutoCompetitionScopeKey(null);
        setCompetition("");
      }
      return;
    }

    if (manualCompetitionScopeKey === competitionScopeKey) {
      if (autoCompetitionScopeKey !== null) setAutoCompetitionScopeKey(null);
      return;
    }

    let cancelled = false;
    const params = new URLSearchParams({ team: debouncedQ.trim() });

    fetch(`/api/matches/team-competition-summary?${params.toString()}`)
      .then(async r => {
        const data = (await r.json().catch(() => ({}))) as {
          competitions?: unknown;
          error?: string;
        };
        if (cancelled || !r.ok) return;

        const competitions = Array.isArray(data.competitions)
          ? data.competitions.filter(
              (value): value is MatchRow["competition"] =>
                value === "LIGUE_1" || value === "CHAMPIONS_LEAGUE",
            )
          : [];
        setTeamCompetitionSummary({ scopeKey: competitionScopeKey, competitions });

        const hasChampionsLeague = competitions.includes("CHAMPIONS_LEAGUE");
        const hasLigue1 = competitions.includes("LIGUE_1");
        const shouldAutoSelectLigue1 = hasLigue1 && !hasChampionsLeague;
        const manualCompetitionForCurrentClub =
          manualCompetitionScopeKey === competitionScopeKey;

        if (competition === "CHAMPIONS_LEAGUE" && shouldAutoSelectLigue1) {
          setCompetition("LIGUE_1");
          setManualCompetitionScopeKey(null);
          if (autoCompetitionScopeKey !== competitionScopeKey) {
            setAutoCompetitionScopeKey(competitionScopeKey);
          }
          return;
        }

        if (shouldAutoSelectLigue1 && !manualCompetitionForCurrentClub) {
          if (competition !== "LIGUE_1") setCompetition("LIGUE_1");
          if (autoCompetitionScopeKey !== competitionScopeKey) {
            setAutoCompetitionScopeKey(competitionScopeKey);
          }
          return;
        }

        if (competition !== "") setCompetition("");
        if (autoCompetitionScopeKey !== null) setAutoCompetitionScopeKey(null);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [
    autoCompetitionScopeKey,
    category,
    competition,
    competitionScopeKey,
    debouncedQ,
    manualCompetitionScopeKey,
    teamCompetitionSummary.scopeKey,
  ]);

  useEffect(() => {
    if (!gameOpen) return;
    function onDoc(e: MouseEvent) {
      if (
        gamePanelRef.current &&
        !gamePanelRef.current.contains(e.target as Node)
      ) {
        setGameOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [gameOpen]);

  const filteredMatches = useMemo(() => {
    if (monthIndex === null) return matches;
    return matches.filter(m => new Date(m.playAt).getMonth() === monthIndex);
  }, [matches, monthIndex]);

  useEffect(() => {
    const teams = new Set<string>();
    for (const match of matches) {
      teams.add(match.team1Name);
      teams.add(match.team2Name);
    }
    setAvailableTeams([...teams].sort((a, b) => a.localeCompare(b)));
  }, [matches]);

  useEffect(() => {
    if (
      selected &&
      !filteredMatches.some(m => m.id === selected.id)
    ) {
      setSelected(null);
    }
  }, [filteredMatches, selected]);

  useEffect(() => {
    if (effectiveCompetition && selected?.competition !== effectiveCompetition) {
      setSelected(null);
    }
  }, [effectiveCompetition, selected]);

  useEffect(() => {
    if (category !== "gameday") {
      setGameOpen(false);
      setSelected(null);
    }
  }, [category]);

  function persistDraft() {
    const payload: DraftPayload = {
      v: 1,
      category,
      season,
      competition: effectiveCompetition,
      q,
      monthIndex,
      selected,
      rating,
      description,
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
      setDraftNotice("Draft saved on this device.");
      setTimeout(() => setDraftNotice(null), 3200);
    } catch {
      setDraftNotice("Could not save draft.");
      setTimeout(() => setDraftNotice(null), 3200);
    }
  }

  function clearDraftStorage() {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
  }

  function handleDelete() {
    photoUploads.forEach(upload => upload.reset());
    setCategory("gameday");
    setSeason("");
    setCompetition("");
    setAutoCompetitionScopeKey(null);
    setManualCompetitionScopeKey(null);
    setTeamCompetitionSummary({ scopeKey: null, competitions: null });
    setQ("");
    setDebouncedQ("");
    setMonthIndex(null);
    setSelected(null);
    setRating("4");
    setDescription("");
    setError(null);
    clearDraftStorage();
    router.push("/memories");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (category !== "gameday") {
      setError(
        "Stadium tour and fitness categories are now available in the form, but publishing is still limited to GameDay for now.",
      );
      return;
    }
    if (!selected) {
      setError("Choose a match from the list.");
      return;
    }
    if (hasBusyPhotoUploads) {
      setError("Wait for every selected photo to finish processing before sharing.");
      return;
    }
    if (hasErroredPhotoUploads) {
      setError("Retry or remove failed photos before sharing this memory.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matchId: selected.id,
          rating: selectedRating,
          description,
          photoIds: readyPhotoIds,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setError(
            "Sign in to publish. You can still fill the form and use Save draft on this device.",
          );
          return;
        }
        setError(
          typeof data.error === "string" ? data.error : "Could not save.",
        );
        return;
      }
      if (data.id) {
        clearDraftStorage();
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

  /** Matches `sign-in-form.tsx` field styling (liquid glass on green). */
  const control = cn(
    "w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-sm text-white",
    "placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/35",
    "[&>option]:bg-[#1b3022] [&>option]:text-white",
  );

  /** Matches sign-in label: small caps, muted sage. */
  const labelEyebrow =
    "text-[10px] uppercase tracking-[0.2em] text-white/45";
  const sectionEyebrow = cn(labelEyebrow, "font-bold");

  const categoryPill = (active: boolean, disabled?: boolean) =>
    cn(
      "rounded-xl border px-4 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors",
      disabled && "cursor-not-allowed border-white/10 text-white/30",
      !disabled &&
        !active &&
        "border-white/20 text-white/70 hover:border-white/30 hover:bg-white/5",
      !disabled &&
        active &&
        "border-white/35 bg-white/15 text-white",
    );

  const selectedRating = Number.parseInt(normalizeStarRating(rating), 10);
  const previewRating = hoveredRating ?? selectedRating;
  const readyPhotoIds = photoUploads.flatMap(upload =>
    upload.state.status === "ready" && upload.state.photoId ? [upload.state.photoId] : [],
  );
  const hasBusyPhotoUploads = photoUploads.some(upload =>
    isPhotoUploadBusy(upload.state.status),
  );
  const hasErroredPhotoUploads = photoUploads.some(
    upload => upload.state.status === "error",
  );

  return (
    <div className="relative isolate mx-auto flex min-h-[min(100vh,920px)] w-full max-w-[1120px] flex-col items-stretch pb-10 md:pb-14">
      <div
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        aria-hidden
      >
        <div className="absolute left-1/2 top-8 h-72 w-[min(140%,48rem)] -translate-x-1/2 rounded-full bg-white/[0.07] blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 translate-x-1/4 translate-y-1/4 rounded-full bg-[#8f9b7e]/15 blur-3xl" />
        <div className="absolute inset-x-0 top-6 mx-auto w-[min(1220px,calc(100%+8rem))] scale-[1.02] opacity-[0.34] blur-[7px] saturate-[0.82]">
          <div className="mb-10 flex items-end justify-between gap-6 px-6 md:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.06]">
                <div className="h-4 w-4 rounded-full border border-white/25" />
              </div>
              <div className="min-w-0 space-y-2">
                <div className="h-2.5 w-28 rounded-full bg-white/12" />
                <div className="h-2.5 w-40 rounded-full bg-white/8" />
              </div>
            </div>
            <div className="space-y-2 text-right">
              <p className="font-ticker text-[1.35rem] font-bold leading-none tracking-tight text-white/70">
                Memories
              </p>
              <div className="ml-auto h-2.5 w-28 rounded-full bg-white/10" />
            </div>
          </div>

          <div
            className="grid grid-cols-1 gap-4 px-6 sm:grid-cols-2 sm:auto-rows-[minmax(160px,auto)] md:px-10 lg:grid-cols-4"
            style={{ gridAutoFlow: "dense" }}
          >
            {FEED_PREVIEW_CARDS.map(card => (
              <div
                key={card.title}
                className={cn(
                  "relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-black/10 p-5 shadow-[0_18px_42px_-26px_rgba(0,0,0,0.55)]",
                  card.className,
                )}
              >
                <div
                  className={cn(
                    "absolute inset-0 bg-gradient-to-br",
                    card.tone,
                  )}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-white/[0.04]" />
                <div className="relative flex h-full flex-col justify-end">
                  <p className="font-display text-xl font-semibold leading-tight tracking-tight text-white/82 md:text-2xl">
                    {card.title}
                  </p>
                  <p className="mt-1.5 font-ticker text-[9px] font-semibold uppercase tracking-[0.2em] text-white/58">
                    {card.meta}
                  </p>
                  <p className="mt-2 line-clamp-3 max-w-[26rem] text-sm leading-relaxed text-white/66">
                    {card.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(27,48,34,0.18)_0%,rgba(27,48,34,0.42)_36%,rgba(27,48,34,0.82)_100%)]" />
      </div>

      <header className="relative z-10 mb-8 max-w-lg space-y-2 text-left">
        <h1 className="font-ticker text-[1.65rem] font-bold leading-[0.95] tracking-tight text-white md:text-[2rem]">
          New memory
        </h1>
        <p className="text-sm leading-relaxed text-white/65">
          Find the fixture, rate the day, and write what you remember.
        </p>
      </header>

      <div
        className={cn(
          "relative z-10 flex flex-1 flex-col overflow-hidden rounded-2xl border border-white/15",
          "bg-white/[0.06] shadow-[0_28px_70px_-20px_rgba(0,0,0,0.5)] backdrop-blur-xl",
        )}
      >
        <form onSubmit={onSubmit} className="flex flex-1 flex-col text-white">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 md:px-8 md:py-5">
            <button
              type="button"
              onClick={handleDelete}
              className="text-[10px] uppercase tracking-[0.2em] text-white/55 underline decoration-white/25 underline-offset-[6px] transition-colors hover:text-white"
            >
              Delete
            </button>
            {draftNotice ? (
              <p className="text-xs text-white/50">{draftNotice}</p>
            ) : null}
          </div>

          <div className="grid flex-1 gap-8 p-5 md:gap-10 md:p-8 lg:grid-cols-[1fr_min(380px,42%)] lg:gap-12">
            <div className="flex min-w-0 flex-col gap-8">
              <section className="space-y-3">
                <h2 className={sectionEyebrow}>Event category</h2>
                <div className="flex flex-wrap gap-2">
                  {EVENT_CATEGORY_OPTIONS.map(option => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setCategory(option.value)}
                      className={categoryPill(category === option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </section>

              {category === "gameday" ? (
                <section className="space-y-4">
                  <h2 className={sectionEyebrow}>{categoryTitle(category)}</h2>
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.45fr)_minmax(15rem,0.95fr)]">
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>Team</span>
                      <input
                        type="search"
                        list="gameday-team-options"
                        value={q}
                        onChange={e => setQ(e.target.value)}
                        placeholder="Search a club already synced in the database"
                        className={control}
                      />
                      <datalist id="gameday-team-options">
                        {availableTeams.map(team => (
                          <option key={team} value={team} />
                        ))}
                      </datalist>
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>Competition</span>
                      <div className="relative">
                        <select
                          value={effectiveCompetition}
                          onChange={e => {
                            const nextCompetition = e.target.value as CompetitionValue;
                            setCompetition(nextCompetition);
                            setAutoCompetitionScopeKey(null);
                            setManualCompetitionScopeKey(
                              buildCompetitionScopeKey(q) ?? GLOBAL_COMPETITION_SCOPE_KEY,
                            );
                            setSeason("");
                            setSelected(null);
                            setGameOpen(false);
                          }}
                          className={cn(control, "appearance-none pr-10")}
                        >
                          <option value="">Any</option>
                          <option value="LIGUE_1">Ligue 1</option>
                          <option
                            value="CHAMPIONS_LEAGUE"
                            disabled={championsLeagueDisabled}
                          >
                            {championsLeagueDisabled
                              ? "Champions League (unavailable)"
                              : "Champions League"}
                          </option>
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
                          aria-hidden
                        />
                      </div>
                      {championsLeagueDisabled ? (
                        <span className="block text-[11px] leading-relaxed text-white/35">
                          Unlocks automatically after a season sync where this club
                          appears in the Champions League.
                        </span>
                      ) : null}
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>Season</span>
                      <div className="relative">
                        <select
                          value={season}
                          onChange={e => setSeason(e.target.value)}
                          className={cn(control, "appearance-none pr-10")}
                        >
                          <option value="">Any</option>
                          {seasons.map(s => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
                          aria-hidden
                        />
                      </div>
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>Month</span>
                      <div className="relative">
                        <select
                          value={monthIndex === null ? "" : String(monthIndex)}
                          onChange={e => {
                            const v = e.target.value;
                            setMonthIndex(v === "" ? null : Number(v));
                          }}
                          className={cn(control, "appearance-none pr-10")}
                        >
                          <option value="">Any</option>
                          {MONTH_INDEX.map((name, i) => (
                            <option key={name} value={String(i)}>
                              {name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
                          aria-hidden
                        />
                      </div>
                    </label>
                    <div
                      ref={gamePanelRef}
                      className="space-y-1.5 sm:col-span-2"
                    >
                      <span className={labelEyebrow}>Game</span>
                      <div className="relative">
                        <button
                          type="button"
                          aria-expanded={gameOpen}
                          aria-haspopup="listbox"
                          onClick={() => setGameOpen(o => !o)}
                          className={cn(
                            control,
                            "flex w-full items-center justify-between text-left",
                          )}
                        >
                          <span
                            className={
                              selected
                                ? "font-medium text-white"
                                : "text-white/45"
                            }
                          >
                            {selected
                              ? shortGameLabel(selected)
                              : "Choose a fixture"}
                          </span>
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 shrink-0 text-white/40 transition-transform",
                              gameOpen && "rotate-180",
                            )}
                            aria-hidden
                          />
                        </button>
                        {gameOpen ? (
                          <ul
                            className="absolute z-20 mt-2 max-h-56 w-full overflow-y-auto rounded-xl border border-white/15 bg-[#1b3022]/95 py-1 shadow-lg shadow-black/30 backdrop-blur-md"
                            role="listbox"
                          >
                            {loading ? (
                              <li className="px-3 py-2 text-xs text-white/45">
                                Searching…
                              </li>
                            ) : filteredMatches.length === 0 ? (
                              <li className="px-3 py-2 text-xs text-white/45">
                                No synced match for this filter yet.
                              </li>
                            ) : (
                              filteredMatches.map(m => {
                                const active = selected?.id === m.id;
                                return (
                                  <li key={m.id}>
                                    <button
                                      type="button"
                                      role="option"
                                      aria-selected={active}
                                      onClick={() => {
                                        setSelected(m);
                                        setGameOpen(false);
                                      }}
                                      className={cn(
                                        "w-full px-3 py-2.5 text-left text-sm transition-colors",
                                        active
                                          ? "bg-white/15 font-medium"
                                          : "hover:bg-white/10",
                                      )}
                                    >
                                      <div className="text-white">
                                        {m.team1Name}{" "}
                                        <span className="font-normal text-white/50">
                                          {scoreLine(m)}
                                        </span>{" "}
                                        {m.team2Name}
                                      </div>
                                      <div className="mt-0.5 text-[11px] text-white/45">
                                        {formatKickoff(m.playAt)} ·{" "}
                                        {competitionLabel(m.competition)} ·{" "}
                                        {m.seasonLabel}
                                        {m.roundTitle ? ` · ${m.roundTitle}` : ""}
                                      </div>
                                    </button>
                                  </li>
                                );
                              })
                            )}
                          </ul>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </section>
              ) : null}

              {category === "stadium_tour" ? (
                <section className="space-y-4">
                  <h2 className={labelEyebrow}>{categoryTitle(category)}</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1.5 sm:col-span-2">
                      <span className={labelEyebrow}>Stadium</span>
                      <input
                        type="text"
                        value={q}
                        onChange={e => setQ(e.target.value)}
                        placeholder="e.g. Parc des Princes, Allianz Arena"
                        className={control}
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>Month</span>
                      <div className="relative">
                        <select
                          value={monthIndex === null ? "" : String(monthIndex)}
                          onChange={e => {
                            const v = e.target.value;
                            setMonthIndex(v === "" ? null : Number(v));
                          }}
                          className={cn(control, "appearance-none pr-10")}
                        >
                          <option value="">Any</option>
                          {MONTH_INDEX.map((name, i) => (
                            <option key={name} value={String(i)}>
                              {name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
                          aria-hidden
                        />
                      </div>
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>Companions</span>
                      <input
                        type="text"
                        placeholder="Who came with you?"
                        className={control}
                      />
                    </label>
                  </div>
                </section>
              ) : null}

              {category === "fitness" ? (
                <section className="space-y-4">
                  <h2 className={labelEyebrow}>{categoryTitle(category)}</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>Discipline</span>
                      <input
                        type="text"
                        value={q}
                        onChange={e => setQ(e.target.value)}
                        placeholder="Run, gym session, yoga, hike…"
                        className={control}
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>Month</span>
                      <div className="relative">
                        <select
                          value={monthIndex === null ? "" : String(monthIndex)}
                          onChange={e => {
                            const v = e.target.value;
                            setMonthIndex(v === "" ? null : Number(v));
                          }}
                          className={cn(control, "appearance-none pr-10")}
                        >
                          <option value="">Any</option>
                          {MONTH_INDEX.map((name, i) => (
                            <option key={name} value={String(i)}>
                              {name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
                          aria-hidden
                        />
                      </div>
                    </label>
                    <label className="space-y-1.5 sm:col-span-2">
                      <span className={labelEyebrow}>Workout or event name</span>
                      <input
                        type="text"
                        placeholder="Morning marathon, boxing class, etc."
                        className={control}
                      />
                    </label>
                  </div>
                </section>
              ) : null}

              {error ? (
                <p className="text-xs text-red-300" role="alert">
                  {error}
                </p>
              ) : null}
            </div>

            <aside className="flex min-w-0 self-start flex-col gap-6 lg:border-l lg:border-white/10 lg:pl-10">
              <section className="space-y-4">
                <h2 className={sectionEyebrow}>Shots</h2>
                <p className="text-xs leading-relaxed text-white/50">
                  Add up to four previews.
                </p>
                {hasBusyPhotoUploads ? (
                  <p className="text-[11px] leading-relaxed text-white/42">
                    Photos are still processing. Share unlocks once every selected
                    photo is ready.
                  </p>
                ) : null}
                {hasErroredPhotoUploads ? (
                  <p className="text-[11px] leading-relaxed text-red-200/80">
                    One or more photos failed. Retry them or remove them before
                    publishing.
                  </p>
                ) : null}
                <div className="grid grid-cols-2 gap-3">
                  {photoUploads.map((upload, i) => {
                    const slot = upload.state;
                    const isUploadingState =
                      slot.status === "compressing" || slot.status === "uploading";
                    const isProcessingState = slot.status === "processing";
                    const isReadyState = slot.status === "ready";
                    const displaySrc =
                      slot.status === "ready"
                        ? slot.mediumUrl ?? slot.smallUrl ?? slot.thumbUrl ?? slot.previewUrl
                        : slot.previewUrl;
                    const srcSet = [slot.smallUrl ? `${slot.smallUrl} 600w` : null, slot.mediumUrl ? `${slot.mediumUrl} 1200w` : null]
                      .filter(Boolean)
                      .join(", ");

                    return (
                      <div
                        key={i}
                        className="group relative aspect-square overflow-hidden rounded-2xl border border-white/15 bg-white/5 shadow-inner"
                      >
                        <input
                          ref={el => {
                            fileInputs.current[i] = el;
                          }}
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={e => {
                            const f = e.target.files?.[0];
                            if (f) {
                              void upload.upload(f);
                            } else {
                              upload.reset();
                            }
                            e.target.value = "";
                          }}
                        />

                        {slot.status === "idle" ? (
                          <button
                            type="button"
                            onClick={() => fileInputs.current[i]?.click()}
                            className="flex h-full w-full flex-col items-center justify-center gap-1 px-2 text-center font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-white/35 transition-colors hover:text-white/55"
                          >
                            <span className="text-lg font-light leading-none text-white/25">
                              +
                            </span>
                            Add
                          </button>
                        ) : (
                          <>
                            {displaySrc ? (
                              // eslint-disable-next-line @next/next/no-img-element -- preview / uploaded media
                              <img
                                src={displaySrc}
                                srcSet={srcSet || undefined}
                                sizes="(max-width: 768px) 50vw, 25vw"
                                alt=""
                                className="h-full w-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <div className="h-full w-full bg-white/[0.04]" />
                            )}

                            {isUploadingState ? (
                              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-3">
                                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/78">
                                  {slot.status === "compressing"
                                    ? "Compressing"
                                    : "Uploading"}
                                </p>
                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                                  <div
                                    className="h-full rounded-full bg-white/75 transition-[width] duration-200"
                                    style={{
                                      width: `${slot.status === "compressing" ? 18 : slot.progress}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            ) : null}

                            {isProcessingState ? (
                              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/38 px-4 text-center backdrop-blur-[2px]">
                                <div className="h-12 w-12 rounded-full border border-white/10 bg-white/[0.05] animate-pulse" />
                                <div className="space-y-1">
                                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/78">
                                    Processing
                                  </p>
                                  <p className="text-[11px] leading-relaxed text-white/52">
                                    Preparing responsive variants for the feed.
                                  </p>
                                </div>
                              </div>
                            ) : null}

                            {slot.status === "error" ? (
                              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/55 px-4 text-center backdrop-blur-sm">
                                <p className="text-[11px] leading-relaxed text-red-100/90">
                                  {slot.error ?? "Photo upload failed."}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => void upload.retry()}
                                  className="rounded-full border border-white/18 bg-white/10 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-white/15"
                                >
                                  Retry
                                </button>
                              </div>
                            ) : null}

                            {isReadyState ? (
                              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3">
                                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-emerald-100/90">
                                  Ready
                                </p>
                                <p className="mt-1 text-[11px] leading-relaxed text-white/62">
                                  This photo will appear on the memory card after sharing.
                                </p>
                              </div>
                            ) : null}

                            <button
                              type="button"
                              onClick={() => upload.reset()}
                              className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
                              aria-label={`Remove photo ${i + 1}`}
                            >
                              <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </aside>

            <section className="space-y-4 rounded-[28px] border border-white/15 bg-black/10 px-5 py-5 shadow-[0_18px_45px_-24px_rgba(0,0,0,0.55)] backdrop-blur-md md:px-6 md:py-6 lg:col-span-2">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <label className="block space-y-1.5" htmlFor="memory-desc">
                  <span className={sectionEyebrow}>
                    Few words to describe this magic moment
                  </span>
                  <span className="block max-w-3xl text-sm leading-relaxed text-white/58">
                    Capture the atmosphere, the key moment, and why this memory
                    deserves a place in your archive.
                  </span>
                </label>

                <div className="space-y-1 lg:min-w-[11.5rem] lg:text-right">
                  <span id="memory-rating-label" className={sectionEyebrow}>
                    Stars
                  </span>
                  <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    <div
                      role="radiogroup"
                      aria-labelledby="memory-rating-label"
                      onMouseLeave={() => setHoveredRating(null)}
                      className="inline-flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.03] px-1.5 py-1"
                    >
                      {STAR_RATING_OPTIONS.map(value => {
                        const active = previewRating >= value;
                        const selected = selectedRating === value;

                        return (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                            onClick={() => setRating(String(value))}
                            onMouseEnter={() => setHoveredRating(value)}
                            onFocus={() => setHoveredRating(value)}
                            onBlur={() => setHoveredRating(null)}
                            className={cn(
                              "group flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150",
                              "focus-visible:outline-none",
                              active ? "text-white" : "text-white/20 hover:text-white/42",
                            )}
                          >
                            <Star
                              className={cn(
                                "h-4.5 w-4.5",
                                active ? "fill-current" : "fill-transparent",
                              )}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <textarea
                id="memory-desc"
                required
                rows={7}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="<Words that last forever>"
                className={cn(
                  control,
                  "min-h-[14rem] resize-y font-sans leading-relaxed md:min-h-[16rem]",
                )}
              />
            </section>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-4 border-t border-white/10 px-5 py-4 md:px-8 md:py-5">
            <button
              type="button"
              onClick={persistDraft}
              className="text-xs text-white/45 underline decoration-white/30 underline-offset-[6px] transition-colors hover:text-white/80"
            >
              Save draft
            </button>
            <button
              type="submit"
              disabled={
                submitting ||
                hasBusyPhotoUploads ||
                hasErroredPhotoUploads ||
                (category === "gameday" && !selected) ||
                category !== "gameday"
              }
              className="rounded-xl bg-white px-6 py-2.5 text-sm font-semibold text-[#1b3022] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]"
            >
              {submitting ? "Sharing…" : "Share"}
            </button>
          </div>
        </form>
      </div>

      <p className="relative z-10 mt-8 text-xs text-white/45">
        <Link
          href="/memories"
          className="underline underline-offset-4 decoration-white/30 transition-colors hover:text-white/80"
        >
          ← Memories
        </Link>
      </p>
    </div>
  );
}
