"use client";

import type { SupportedCompetition } from "@/lib/football/competitions";
import { ChevronDown, Star } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { PhotoUploadGrid } from "@/components/aiguille/photo-upload-grid";
import {
  competitionLabel,
  isSupportedCompetition,
  SUPPORTED_COMPETITIONS,
} from "@/lib/football/competitions";
import { memoriesLocale, type MemoriesLang } from "@/lib/memories/lang";
import { cn } from "@/lib/utils";

type MatchRow = {
  id: string;
  competition: SupportedCompetition;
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

const DRAFT_KEY = "aiguille-memory-draft-v1";

const ALL_GAMEDAY_COMPETITIONS = [...SUPPORTED_COMPETITIONS];

const STAR_RATING_OPTIONS = [1, 2, 3, 4, 5] as const;
const GLOBAL_COMPETITION_SCOPE_KEY = "__global__";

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

function formatKickoff(iso: string, lang: MemoriesLang) {
  try {
    return new Intl.DateTimeFormat(memoriesLocale(lang), {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function monthIndexFromIso(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date.getUTCMonth();
}

function scoreLine(m: MatchRow, lang: MemoriesLang) {
  if (m.score1 == null || m.score2 == null) return lang === "fr" ? "contre" : "vs";
  return `${m.score1}–${m.score2}`;
}

function shortGameLabel(m: MatchRow, lang: MemoriesLang) {
  const a = m.team1Name.slice(0, 4);
  const b = m.team2Name.slice(0, 4);
  return `${a}. ${lang === "fr" ? "c." : "vs"} ${b}. · ${competitionLabel(m.competition, lang)}`;
}

function categoryTitle(category: EventCategory, lang: MemoriesLang) {
  if (category === "stadium_tour") return lang === "fr" ? "Détails de la visite du stade" : "Stadium tour details";
  if (category === "fitness") return lang === "fr" ? "Détails de l'événement sportif" : "Fitness event details";
  return lang === "fr" ? "Détails du match" : "GameDay details";
}

function parseCompetitionValue(value: string): CompetitionValue {
  return isSupportedCompetition(value) ? value : "";
}

function normalizeStarRating(value: string) {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) return "4";
  return String(Math.min(5, Math.max(1, Math.round(parsed))));
}

function normalizeTeamSearch(value: string) {
  return value.trim().toLowerCase();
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
  stadiumTourDate?: string;
  fitnessDate?: string;
  fitnessCity?: string;
  fitnessCountry?: string;
  fitnessEventName?: string;
};

export function NewMemoryForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const lang: MemoriesLang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const gamePanelRef = useRef<HTMLDivElement>(null);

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
  const [stadiumTourDate, setStadiumTourDate] = useState("");
  const [fitnessDate, setFitnessDate] = useState("");
  const [fitnessCity, setFitnessCity] = useState("");
  const [fitnessCountry, setFitnessCountry] = useState("");
  const [fitnessEventName, setFitnessEventName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [photoGridState, setPhotoGridState] = useState({
    readyPhotoIds: [] as string[],
    hasBusy: false,
    hasErrored: false,
  });
  const [photoGridResetKey, setPhotoGridResetKey] = useState(0);
  const EVENT_CATEGORY_OPTIONS: Array<{ value: EventCategory; label: string }> = [
    {
      value: "stadium_tour",
      label: lang === "fr" ? "Visite de stade" : "Stadium tour",
    },
    { value: "gameday", label: lang === "fr" ? "Jour de match" : "GameDay" },
    {
      value: "fitness",
      label: lang === "fr" ? "Événement sportif" : "Fitness event",
    },
  ];
  const monthLabels = Array.from({ length: 12 }, (_, index) =>
    new Intl.DateTimeFormat(memoriesLocale(lang), { month: "long" }).format(
      new Date(Date.UTC(2024, index, 1)),
    ),
  );
  const t = {
    previewMemories: lang === "fr" ? "Souvenirs" : "Memories",
    headerTitle: lang === "fr" ? "Nouveau souvenir" : "New memory",
    headerIntro:
      lang === "fr"
        ? "Trouve le match, note la journée et écris ce dont tu te souviens."
        : "Find the fixture, rate the day, and write what you remember.",
    delete: lang === "fr" ? "Supprimer" : "Delete",
    eventCategory: lang === "fr" ? "Catégorie d'événement" : "Event category",
    team: lang === "fr" ? "Club" : "Team",
    teamPlaceholder:
      lang === "fr"
        ? "Recherche un club déjà synchronisé dans la base"
        : "Search a club already synced in the database",
    competition: lang === "fr" ? "Compétition" : "Competition",
    any: lang === "fr" ? "Toutes" : "Any",
    competitionLoading:
      lang === "fr" ? "Chargement des compétitions…" : "Loading competitions…",
    noCompetitionsInDb:
      lang === "fr"
        ? "Aucun match de ce club n’est synchronisé pour l’instant — ajuste la recherche du club."
        : "No matches for this club in the database yet — try adjusting the club name.",
    season: lang === "fr" ? "Saison" : "Season",
    month: lang === "fr" ? "Mois" : "Month",
    game: lang === "fr" ? "Match" : "Game",
    chooseFixture: lang === "fr" ? "Choisir un match" : "Choose a fixture",
    searching: lang === "fr" ? "Recherche..." : "Searching…",
    noMatchYet:
      lang === "fr"
        ? "Aucun match synchronisé pour ce filtre pour l'instant."
        : "No synced match for this filter yet.",
    stadium: lang === "fr" ? "Stade" : "Stadium",
    stadiumPlaceholder:
      lang === "fr"
        ? "ex. Stadium de Toulouse, Parc des Princes"
        : "e.g. Parc des Princes, Allianz Arena",
    companions: lang === "fr" ? "Accompagnateurs" : "Companions",
    companionsPlaceholder:
      lang === "fr" ? "Qui est venu avec toi ?" : "Who came with you?",
    discipline: lang === "fr" ? "Discipline" : "Discipline",
    disciplinePlaceholder:
      lang === "fr" ? "Course, salle, yoga, randonnée..." : "Run, gym session, yoga, hike…",
    date: lang === "fr" ? "Date" : "Date",
    city: lang === "fr" ? "Ville" : "City",
    cityPlaceholder:
      lang === "fr" ? "Paris, Madrid, Berlin..." : "Paris, Madrid, Berlin…",
    country: lang === "fr" ? "Pays" : "Country",
    countryPlaceholder:
      lang === "fr" ? "France, Espagne, Allemagne..." : "France, Spain, Germany…",
    workoutName:
      lang === "fr" ? "Nom de la séance ou de l'événement" : "Workout or event name",
    workoutPlaceholder:
      lang === "fr"
        ? "Marathon du matin, cours de boxe, etc."
        : "Morning marathon, boxing class, etc.",
    shots: lang === "fr" ? "Photos" : "Shots",
    shotsHelp: lang === "fr" ? "Ajoute jusqu'à quatre aperçus." : "Add up to four previews.",
    shotsProcessing:
      lang === "fr"
        ? "Les photos sont encore en cours de traitement. Le partage se débloque une fois chaque photo prête."
        : "Photos are still processing. Share unlocks once every selected photo is ready.",
    shotsFailed:
      lang === "fr"
        ? "Une ou plusieurs photos ont échoué. Réessaie-les ou supprime-les avant de publier."
        : "One or more photos failed. Retry them or remove them before publishing.",
    add: lang === "fr" ? "Ajouter" : "Add",
    compressing: lang === "fr" ? "Compression" : "Compressing",
    uploading: lang === "fr" ? "Envoi" : "Uploading",
    processing: lang === "fr" ? "Traitement" : "Processing",
    responsiveVariants:
      lang === "fr"
        ? "Préparation des variantes responsives pour le feed."
        : "Preparing responsive variants for the feed.",
    photoUploadFailed:
      lang === "fr" ? "L'envoi de la photo a échoué." : "Photo upload failed.",
    retry: lang === "fr" ? "Réessayer" : "Retry",
    ready: lang === "fr" ? "Prête" : "Ready",
    readyBody:
      lang === "fr"
        ? "Cette photo apparaîtra sur la carte souvenir après le partage."
        : "This photo will appear on the memory card after sharing.",
    wordsTitle:
      lang === "fr"
        ? "Quelques mots pour décrire ce moment magique"
        : "Few words to describe this magic moment",
    wordsHelp:
      lang === "fr"
        ? "Capture l'atmosphère, le moment clé et pourquoi ce souvenir mérite une place dans ton archive."
        : "Capture the atmosphere, the key moment, and why this memory deserves a place in your archive.",
    stars: lang === "fr" ? "Étoiles" : "Stars",
    wordsPlaceholder:
      lang === "fr" ? "<Des mots qui durent toujours>" : "<Words that last forever>",
    saveDraft: lang === "fr" ? "Sauvegarder le brouillon" : "Save draft",
    shareBusy: lang === "fr" ? "Partage..." : "Sharing…",
    share: lang === "fr" ? "Partager" : "Share",
    back: lang === "fr" ? "← Souvenirs" : "← Memories",
    draftSaved:
      lang === "fr" ? "Brouillon enregistré sur cet appareil." : "Draft saved on this device.",
    draftFailed:
      lang === "fr" ? "Impossible d'enregistrer le brouillon." : "Could not save draft.",
    errorDb:
      lang === "fr" ? "La base de données n'est pas configurée." : "Database is not configured.",
    errorSearch: lang === "fr" ? "La recherche a échoué." : "Search failed.",
    errorChooseMatch:
      lang === "fr" ? "Choisis un match dans la liste." : "Choose a match from the list.",
    errorEnterStadium:
      lang === "fr" ? "Entre le stade ou le lieu de cette visite." : "Enter the stadium or venue for this tour.",
    errorAddDiscipline:
      lang === "fr"
        ? "Ajoute au moins une discipline ou un nom d'événement."
        : "Add at least a discipline or an event name.",
    errorWaitPhotos:
      lang === "fr"
        ? "Attends que toutes les photos sélectionnées aient fini leur traitement avant de partager."
        : "Wait for every selected photo to finish processing before sharing.",
    errorRetryPhotos:
      lang === "fr"
        ? "Réessaie ou supprime les photos en échec avant de partager ce souvenir."
        : "Retry or remove failed photos before sharing this memory.",
    errorSignIn:
      lang === "fr"
        ? "Connecte-toi pour publier. Tu peux quand même remplir le formulaire et utiliser la sauvegarde du brouillon sur cet appareil."
        : "Sign in to publish. You can still fill the form and use Save draft on this device.",
    errorCouldNotSave:
      lang === "fr" ? "Impossible d'enregistrer." : "Could not save.",
    errorUnexpected:
      lang === "fr" ? "Réponse inattendue." : "Unexpected response.",
    errorNetwork: lang === "fr" ? "Erreur réseau." : "Network error.",
    star: lang === "fr" ? "étoile" : "star",
    starsPlural: lang === "fr" ? "étoiles" : "stars",
    removePhoto: lang === "fr" ? "Supprimer la photo" : "Remove photo",
  };
  const previewCards = useMemo(
    () =>
      lang === "fr"
        ? [
            {
              ...FEED_PREVIEW_CARDS[0],
              meta: "AVR. 2025",
              body: "But tardif. Projecteurs. Tout le virage sautait ensemble.",
            },
            {
              ...FEED_PREVIEW_CARDS[1],
              meta: "FÉV. 2025",
              body: "Nuit froide, énorme ambiance, écharpes relevées partout.",
            },
            {
              ...FEED_PREVIEW_CARDS[2],
              meta: "NOV. 2024",
              body: "Un nul tendu qui avait quand même quelque chose de cinématographique.",
            },
            {
              ...FEED_PREVIEW_CARDS[3],
              meta: "MAR. 2025",
              body: "Grands moments, transitions rapides, chants sans fin derrière le but.",
            },
            {
              ...FEED_PREVIEW_CARDS[4],
              meta: "JANV. 2025",
              body: "Une de ces soirées où chaque tacle semblait plus fort que d'habitude.",
            },
            {
              ...FEED_PREVIEW_CARDS[5],
              meta: "MAI 2025",
              body: "Toit ouvert, retournement tardif, le genre de fin que l'on rejoue pendant des années.",
            },
          ]
        : FEED_PREVIEW_CARDS,
    [lang],
  );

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

  const gamedayCompetitionOptions = useMemo((): SupportedCompetition[] => {
    if (category !== "gameday") return ALL_GAMEDAY_COMPETITIONS;
    if (!competitionScopeKey) return ALL_GAMEDAY_COMPETITIONS;
    if (syncedCompetitionsForTeam === null) return [];
    return syncedCompetitionsForTeam;
  }, [category, competitionScopeKey, syncedCompetitionsForTeam]);

  const competitionSelectLoading =
    category === "gameday" && Boolean(competitionScopeKey) && syncedCompetitionsForTeam === null;

  const gamedayCompetitionSelectValue = useMemo(() => {
    if (competitionSelectLoading) return "";
    if (!effectiveCompetition) return "";
    if (gamedayCompetitionOptions.length === 0) return "";
    return gamedayCompetitionOptions.includes(effectiveCompetition) ? effectiveCompetition : "";
  }, [competitionSelectLoading, effectiveCompetition, gamedayCompetitionOptions]);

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
      setStadiumTourDate(typeof d.stadiumTourDate === "string" ? d.stadiumTourDate : "");
      setFitnessDate(typeof d.fitnessDate === "string" ? d.fitnessDate : "");
      setFitnessCity(typeof d.fitnessCity === "string" ? d.fitnessCity : "");
      setFitnessCountry(typeof d.fitnessCountry === "string" ? d.fitnessCountry : "");
      setFitnessEventName(
        typeof d.fitnessEventName === "string" ? d.fitnessEventName : "",
      );
    } catch {
      /* ignore */
    }
  }, []);

  const searchUrl = useMemo(() => {
    if (category !== "gameday") return null;
    const params = new URLSearchParams();
    if (debouncedQ.length >= 2) {
      params.set("q", debouncedQ);
    }
    if (effectiveCompetition) params.set("competition", effectiveCompetition);
    if (season) params.set("season", season);
    params.set("mode", "browse");
    params.set("limit", "120");
    return `/api/matches?${params.toString()}`;
  }, [category, debouncedQ, effectiveCompetition, season]);

  const runSearch = useCallback(async () => {
    if (category !== "gameday" || !searchUrl) {
      setMatches([]);
      setLoading(false);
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
        setError(t.errorDb);
        return;
      }
      const nextMatches = Array.isArray(data.matches) ? (data.matches as MatchRow[]) : [];
      setMatches(nextMatches);
    } catch {
      setMatches([]);
      setError(t.errorSearch);
    } finally {
      setLoading(false);
    }
  }, [category, searchUrl, t.errorDb, t.errorSearch]);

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
                typeof value === "string" && isSupportedCompetition(value),
            )
          : [];
        setTeamCompetitionSummary({ scopeKey: competitionScopeKey, competitions });

        setCompetition(prev => {
          if (competitions.length === 0) return "";
          if (prev && !competitions.includes(prev)) return "";
          return prev;
        });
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

  const availableMonthIndexes = useMemo(() => {
    const monthSet = new Set<number>();

    for (const match of matches) {
      const index = monthIndexFromIso(match.playAt);
      if (index !== null) monthSet.add(index);
    }

    return [...monthSet].sort((a, b) => a - b);
  }, [matches]);

  const gamedayMonthOptions = useMemo(
    () =>
      availableMonthIndexes.map(index => ({
        index,
        label: monthLabels[index] ?? String(index + 1),
      })),
    [availableMonthIndexes, monthLabels],
  );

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
    return matches.filter(m => monthIndexFromIso(m.playAt) === monthIndex);
  }, [matches, monthIndex]);

  useEffect(() => {
    if (category !== "gameday") return;
    if (monthIndex === null) return;
    if (availableMonthIndexes.includes(monthIndex)) return;
    setMonthIndex(null);
  }, [availableMonthIndexes, category, monthIndex]);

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
      stadiumTourDate,
      fitnessDate,
      fitnessCity,
      fitnessCountry,
      fitnessEventName,
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
      setDraftNotice(t.draftSaved);
      setTimeout(() => setDraftNotice(null), 3200);
    } catch {
      setDraftNotice(t.draftFailed);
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
    setStadiumTourDate("");
    setFitnessDate("");
    setFitnessCity("");
    setFitnessCountry("");
    setFitnessEventName("");
    setError(null);
    setPhotoGridResetKey(value => value + 1);
    clearDraftStorage();
    router.push(lang === "fr" ? "/memories?lang=fr" : "/memories");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedQuery = q.trim();
    const trimmedFitnessEventName = fitnessEventName.trim();
    const trimmedFitnessCity = fitnessCity.trim();
    const trimmedFitnessCountry = fitnessCountry.trim();

    if (category === "gameday" && !selected) {
      setError(t.errorChooseMatch);
      return;
    }
    if (category === "stadium_tour" && !trimmedQuery) {
      setError(t.errorEnterStadium);
      return;
    }
    if (category === "fitness" && !trimmedQuery && !trimmedFitnessEventName) {
      setError(t.errorAddDiscipline);
      return;
    }
    if (photoGridState.hasBusy) {
      setError(t.errorWaitPhotos);
      return;
    }
    if (photoGridState.hasErrored) {
      setError(t.errorRetryPhotos);
      return;
    }
    setSubmitting(true);
    try {
      const payload =
        category === "gameday"
          ? {
              category: "GAMEDAY" as const,
              matchId: selected?.id,
              rating: selectedRating,
              description,
              photoIds: photoGridState.readyPhotoIds,
            }
          : category === "stadium_tour"
            ? {
                category: "STADIUM_TOUR" as const,
                locationName: trimmedQuery,
                occurredAt: stadiumTourDate || null,
                rating: selectedRating,
                description,
                photoIds: photoGridState.readyPhotoIds,
              }
            : {
                category: "FITNESS" as const,
                title: trimmedFitnessEventName || trimmedQuery,
                subtitle:
                  trimmedFitnessEventName &&
                  trimmedQuery &&
                  trimmedFitnessEventName !== trimmedQuery
                    ? trimmedQuery
                    : null,
                occurredAt: fitnessDate || null,
                locationCity: trimmedFitnessCity || null,
                locationCountry: trimmedFitnessCountry || null,
                rating: selectedRating,
                description,
                photoIds: photoGridState.readyPhotoIds,
              };

      const res = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setError(t.errorSignIn);
          return;
        }
        setError(
          typeof data.error === "string" ? data.error : t.errorCouldNotSave,
        );
        return;
      }
      if (data.id) {
        clearDraftStorage();
        router.push(lang === "fr" ? `/memories/${data.id}?lang=fr` : `/memories/${data.id}`);
        return;
      }
      setError(t.errorUnexpected);
    } catch {
      setError(t.errorNetwork);
    } finally {
      setSubmitting(false);
    }
  }

  /** Matches `sign-in-form.tsx` field styling (liquid glass on green). */
  const control = cn(
    "min-h-11 w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-sm text-white",
    "placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/35",
    "[&>option]:bg-[#1b3022] [&>option]:text-white",
  );

  /** Matches sign-in label: small caps, muted sage. */
  const labelEyebrow =
    "text-[10px] uppercase tracking-[0.2em] text-white/45";
  const sectionEyebrow = cn(labelEyebrow, "font-bold");

  const categoryPill = (active: boolean, disabled?: boolean) =>
    cn(
      "min-h-11 rounded-xl border px-4 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors",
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
  const canShareCurrentCategory =
    category === "gameday"
      ? Boolean(selected)
      : category === "stadium_tour"
        ? q.trim().length > 0
        : q.trim().length > 0 || fitnessEventName.trim().length > 0;

  return (
    <div className="relative isolate mx-auto flex min-h-[min(100vh,920px)] w-full max-w-[1120px] flex-col items-stretch pb-6 md:pb-14">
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
                {t.previewMemories}
              </p>
              <div className="ml-auto h-2.5 w-28 rounded-full bg-white/10" />
            </div>
          </div>

          <div
            className="grid grid-cols-1 gap-4 px-6 sm:grid-cols-2 sm:auto-rows-[minmax(160px,auto)] md:px-10 lg:grid-cols-4"
            style={{ gridAutoFlow: "dense" }}
          >
            {previewCards.map(card => (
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
                  <p className="font-ticker text-xl font-bold leading-[0.95] tracking-tight text-white/82 md:text-2xl">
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

      <header className="relative z-10 mb-5 max-w-lg space-y-2 text-left md:mb-8">
        <h1 className="font-ticker text-[1.65rem] font-bold leading-[0.95] tracking-tight text-white md:text-[2rem]">
          {t.headerTitle}
        </h1>
        <p className="text-sm leading-relaxed text-white/65">
          {t.headerIntro}
        </p>
      </header>

      <div
        className={cn(
          "relative z-10 flex flex-1 flex-col overflow-hidden rounded-2xl border border-white/15",
          "bg-white/[0.06] shadow-[0_28px_70px_-20px_rgba(0,0,0,0.5)] backdrop-blur-xl",
        )}
      >
        <form onSubmit={onSubmit} className="flex flex-1 flex-col text-white">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 md:px-8 md:py-5">
            <button
              type="button"
              onClick={handleDelete}
              className="min-h-10 text-[10px] uppercase tracking-[0.2em] text-white/55 underline decoration-white/25 underline-offset-[6px] transition-colors hover:text-white md:min-h-0"
            >
              {t.delete}
            </button>
            {draftNotice ? (
              <p className="text-xs text-white/50">{draftNotice}</p>
            ) : null}
          </div>

          <div className="grid flex-1 gap-6 p-4 md:gap-10 md:p-8 lg:grid-cols-[1fr_min(380px,42%)] lg:gap-12">
            <div className="flex min-w-0 flex-col gap-6 md:gap-8">
              <section className="space-y-3">
                <h2 className={sectionEyebrow}>{t.eventCategory}</h2>
                <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3 sm:flex sm:flex-wrap">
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
                  <h2 className={sectionEyebrow}>{categoryTitle(category, lang)}</h2>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.45fr)_minmax(15rem,0.95fr)]">
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>{t.team}</span>
                      <input
                        type="search"
                        list="gameday-team-options"
                        value={q}
                        onChange={e => setQ(e.target.value)}
                        placeholder={t.teamPlaceholder}
                        className={control}
                      />
                      <datalist id="gameday-team-options">
                        {availableTeams.map(team => (
                          <option key={team} value={team} />
                        ))}
                      </datalist>
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>{t.competition}</span>
                      <div className="relative">
                        <select
                          value={gamedayCompetitionSelectValue}
                          disabled={competitionSelectLoading}
                          title={competitionSelectLoading ? t.competitionLoading : undefined}
                          aria-busy={competitionSelectLoading}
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
                          <option value="">
                            {competitionSelectLoading ? t.competitionLoading : t.any}
                          </option>
                          {gamedayCompetitionOptions.map(c => (
                            <option key={c} value={c}>
                              {competitionLabel(c, lang)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
                          aria-hidden
                        />
                      </div>
                      {competitionScopeKey &&
                      syncedCompetitionsForTeam &&
                      syncedCompetitionsForTeam.length === 0 ? (
                        <span className="block text-[11px] leading-relaxed text-white/35">
                          {t.noCompetitionsInDb}
                        </span>
                      ) : null}
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>{t.season}</span>
                      <div className="relative">
                        <select
                          value={season}
                          onChange={e => setSeason(e.target.value)}
                          className={cn(control, "appearance-none pr-10")}
                        >
                          <option value="">{t.any}</option>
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
                      <span className={labelEyebrow}>{t.month}</span>
                      <div className="relative">
                        <select
                          value={monthIndex === null ? "" : String(monthIndex)}
                          disabled={!loading && gamedayMonthOptions.length === 0}
                          onChange={e => {
                            const v = e.target.value;
                            setMonthIndex(v === "" ? null : Number(v));
                            setSelected(null);
                            setGameOpen(false);
                          }}
                          className={cn(control, "appearance-none pr-10")}
                        >
                          <option value="">{t.any}</option>
                          {gamedayMonthOptions.map(({ index, label }) => (
                            <option key={label} value={String(index)}>
                              {label}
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
                      <span className={labelEyebrow}>{t.game}</span>
                      <div className="relative">
                        <button
                          type="button"
                          aria-expanded={gameOpen}
                          aria-haspopup="listbox"
                          onClick={() => setGameOpen(o => !o)}
                          className={cn(
                            control,
                            "flex min-h-11 w-full items-center justify-between text-left",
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
                              ? shortGameLabel(selected, lang)
                              : t.chooseFixture}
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
                            className="absolute z-20 mt-2 max-h-[min(18rem,55vh)] w-full overflow-y-auto rounded-xl border border-white/15 bg-[#1b3022]/95 py-1 shadow-lg shadow-black/30 backdrop-blur-md"
                            role="listbox"
                          >
                            {loading ? (
                              <li className="px-3 py-2 text-xs text-white/45">
                                {t.searching}
                              </li>
                            ) : filteredMatches.length === 0 ? (
                              <li className="px-3 py-2 text-xs text-white/45">
                                {t.noMatchYet}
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
                                        "min-h-12 w-full px-3 py-2.5 text-left text-sm transition-colors",
                                        active
                                          ? "bg-white/15 font-medium"
                                          : "hover:bg-white/10",
                                      )}
                                    >
                                      <div className="text-white">
                                        {m.team1Name}{" "}
                                        <span className="font-normal text-white/50">
                                          {scoreLine(m, lang)}
                                        </span>{" "}
                                        {m.team2Name}
                                      </div>
                                      <div className="mt-0.5 text-[11px] text-white/45">
                                        {formatKickoff(m.playAt, lang)} ·{" "}
                                        {competitionLabel(m.competition, lang)} ·{" "}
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
                  <h2 className={sectionEyebrow}>{categoryTitle(category, lang)}</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1.5 sm:col-span-2">
                      <span className={labelEyebrow}>{t.stadium}</span>
                      <input
                        type="text"
                        value={q}
                        onChange={e => setQ(e.target.value)}
                        placeholder={t.stadiumPlaceholder}
                        className={control}
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>{t.month}</span>
                      <div className="relative">
                        <select
                          value={monthIndex === null ? "" : String(monthIndex)}
                          onChange={e => {
                            const v = e.target.value;
                            setMonthIndex(v === "" ? null : Number(v));
                          }}
                          className={cn(control, "appearance-none pr-10")}
                        >
                          <option value="">{t.any}</option>
                          {monthLabels.map((name, i) => (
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
                      <span className={labelEyebrow}>{t.companions}</span>
                      <input
                        type="text"
                        placeholder={t.companionsPlaceholder}
                        className={control}
                      />
                    </label>
                  </div>
                </section>
              ) : null}

              {category === "fitness" ? (
                <section className="space-y-4">
                  <h2 className={sectionEyebrow}>{categoryTitle(category, lang)}</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>{t.discipline}</span>
                      <input
                        type="text"
                        value={q}
                        onChange={e => setQ(e.target.value)}
                        placeholder={t.disciplinePlaceholder}
                        className={control}
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>{t.date}</span>
                      <input
                        type="date"
                        value={fitnessDate}
                        onChange={e => setFitnessDate(e.target.value)}
                        className={cn(control, "[color-scheme:dark]")}
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>{t.city}</span>
                      <input
                        type="text"
                        value={fitnessCity}
                        onChange={e => setFitnessCity(e.target.value)}
                        placeholder={t.cityPlaceholder}
                        autoComplete="address-level2"
                        className={control}
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className={labelEyebrow}>{t.country}</span>
                      <input
                        type="text"
                        value={fitnessCountry}
                        onChange={e => setFitnessCountry(e.target.value)}
                        placeholder={t.countryPlaceholder}
                        autoComplete="country-name"
                        className={control}
                      />
                    </label>
                    <label className="space-y-1.5 sm:col-span-2">
                      <span className={labelEyebrow}>{t.workoutName}</span>
                      <input
                        type="text"
                        value={fitnessEventName}
                        onChange={e => setFitnessEventName(e.target.value)}
                        placeholder={t.workoutPlaceholder}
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
                <h2 className={sectionEyebrow}>{t.shots}</h2>
                <PhotoUploadGrid
                  lang={lang}
                  resetKey={photoGridResetKey}
                  onStateChange={setPhotoGridState}
                />
              </section>
            </aside>

            <section className="space-y-4 rounded-2xl border border-white/15 bg-black/10 px-4 py-5 shadow-[0_18px_45px_-24px_rgba(0,0,0,0.55)] backdrop-blur-md md:rounded-[28px] md:px-6 md:py-6 lg:col-span-2">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <label className="block space-y-1.5" htmlFor="memory-desc">
                  <span className={sectionEyebrow}>
                    {t.wordsTitle}
                  </span>
                  <span className="block max-w-3xl text-sm leading-relaxed text-white/58">
                    {t.wordsHelp}
                  </span>
                </label>

                <div className="space-y-1 lg:min-w-[11.5rem] lg:text-right">
                  <span id="memory-rating-label" className={sectionEyebrow}>
                    {t.stars}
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
                            aria-label={`${value} ${value === 1 ? t.star : t.starsPlural}`}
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
                placeholder={t.wordsPlaceholder}
                className={cn(
                  control,
                  "min-h-[12rem] resize-y font-sans leading-relaxed md:min-h-[16rem]",
                )}
              />
            </section>
          </div>

          <div className="sticky bottom-0 z-20 flex flex-col-reverse gap-3 border-t border-white/10 bg-[var(--aiguille-green)]/92 px-4 py-3 backdrop-blur-md sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-4 md:static md:bg-transparent md:px-8 md:py-5 md:backdrop-blur-none">
            <button
              type="button"
              onClick={persistDraft}
              className="min-h-10 text-center text-xs text-white/45 underline decoration-white/30 underline-offset-[6px] transition-colors hover:text-white/80 sm:min-h-0"
            >
              {t.saveDraft}
            </button>
            <button
              type="submit"
              disabled={
                submitting ||
                photoGridState.hasBusy ||
                photoGridState.hasErrored ||
                !canShareCurrentCategory
              }
              className="min-h-12 rounded-xl bg-white px-6 py-2.5 text-sm font-semibold text-[#1b3022] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98] sm:min-h-0"
            >
              {submitting ? t.shareBusy : t.share}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}
