import type { MemoryCardModel, MemoryCategoryValue } from "@/components/aiguille/memory-types";
import type { MemoriesLang } from "@/lib/memories/lang";
import { memoriesLocale } from "@/lib/memories/lang";

type CompetitionValue = "LIGUE_1" | "CHAMPIONS_LEAGUE";

type DisplayableMatch = {
  competition?: CompetitionValue;
  seasonLabel?: string;
  playAt: Date;
  team1Name: string;
  team2Name: string;
  score1: number | null;
  score2: number | null;
  venue?: string | null;
  roundTitle?: string | null;
} | null;

type DisplayableMemory = {
  category: MemoryCategoryValue;
  title: string | null;
  subtitle: string | null;
  occurredAt: Date | null;
  locationName: string | null;
  locationCity: string | null;
  locationCountry: string | null;
  match: DisplayableMatch;
};

export type MemoryCardSource = {
  id: string;
  description: string;
  rating: number;
  _count?: { comments: number };
  profile: { handle: string };
  media: MemoryCardModel["media"];
  category: MemoryCategoryValue;
  title: string | null;
  subtitle: string | null;
  occurredAt: Date | null;
  locationName: string | null;
  locationCity: string | null;
  locationCountry: string | null;
  match: DisplayableMatch;
};

function normalizeText(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function compactParts(parts: Array<string | null>) {
  return parts.map(normalizeText).filter((value): value is string => Boolean(value));
}

export function memoryCategoryLabel(category: MemoryCategoryValue, lang: MemoriesLang = "en") {
  if (category === "STADIUM_TOUR") return lang === "fr" ? "Visite de stade" : "Stadium tour";
  if (category === "FITNESS") return lang === "fr" ? "Événement sportif" : "Fitness event";
  return lang === "fr" ? "Jour de match" : "GameDay";
}

export function memoryScoreLine(match: DisplayableMatch, lang: MemoriesLang = "en") {
  if (!match) return null;
  if (match.score1 == null || match.score2 == null) return lang === "fr" ? "contre" : "vs";
  return `${match.score1}–${match.score2}`;
}

export function memoryHeadline(memory: DisplayableMemory, lang: MemoriesLang = "en") {
  if (memory.category === "GAMEDAY" && memory.match) {
    const score = memoryScoreLine(memory.match, lang);
    return `${memory.match.team1Name} ${score} ${memory.match.team2Name}`;
  }

  return (
    normalizeText(memory.title) ??
    normalizeText(memory.locationName) ??
    normalizeText(memory.subtitle) ??
    memoryCategoryLabel(memory.category, lang)
  );
}

export function memoryLocationLabel(memory: DisplayableMemory) {
  const cityCountry = compactParts([memory.locationCity, memory.locationCountry]).join(", ");
  const leading = normalizeText(memory.locationName);

  if (leading && cityCountry) return `${leading} · ${cityCountry}`;
  return leading ?? (cityCountry || null);
}

type DateOptions = {
  monthOnly?: boolean;
  useUtc?: boolean;
  lang?: MemoriesLang;
};

function formatDate(value: Date | null | undefined, options: DateOptions = {}) {
  if (!value) return null;
  const locale = memoriesLocale(options.lang ?? "en");
  if (options.monthOnly) {
    const parts = new Intl.DateTimeFormat(locale, {
      month: "short",
      year: "numeric",
      ...(options.useUtc ? { timeZone: "UTC" } : {}),
    }).formatToParts(value);
    const monthPart = parts.find(part => part.type === "month")?.value ?? "";
    const yearPart = parts.find(part => part.type === "year")?.value ?? "";
    const monthLabel =
      options.lang === "fr"
        ? monthPart.toUpperCase()
        : monthPart.endsWith(".")
          ? monthPart.toUpperCase()
          : `${monthPart.toUpperCase()}.`;
    return [monthLabel, yearPart].filter(Boolean).join(" ");
  }

  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    ...(options.useUtc ? { timeZone: "UTC" } : {}),
  }).format(value);
}

export function memoryCardMeta(memory: DisplayableMemory, lang: MemoriesLang = "en") {
  if (memory.category === "GAMEDAY" && memory.match) {
    return (
      formatDate(memory.match.playAt, { monthOnly: true, lang }) ??
      (lang === "fr" ? "JOUR DE MATCH" : "MATCHDAY")
    );
  }

  const parts = [memoryCategoryLabel(memory.category, lang).toUpperCase()];
  const dateLabel = formatDate(memory.occurredAt, {
    monthOnly: true,
    useUtc: true,
    lang,
  });
  if (dateLabel) parts.push(dateLabel);
  return parts.join(" · ");
}

export function memoryHeaderMeta(memory: DisplayableMemory, lang: MemoriesLang = "en") {
  if (memory.category === "GAMEDAY" && memory.match) {
    const parts = [
      formatDate(memory.match.playAt, { lang }),
      memory.match.competition === "LIGUE_1"
        ? "Ligue 1"
        : memory.match.competition === "CHAMPIONS_LEAGUE"
          ? lang === "fr"
            ? "Ligue des champions"
            : "Champions League"
          : null,
      normalizeText(memory.match.seasonLabel),
    ];
    return compactParts(parts).join(" · ");
  }

  const parts = [
    formatDate(memory.occurredAt, { useUtc: true, lang }),
    memoryCategoryLabel(memory.category, lang),
    memoryLocationLabel(memory),
  ];

  return compactParts(parts).join(" · ");
}

export function memorySecondaryLine(memory: DisplayableMemory, lang: MemoriesLang = "en") {
  if (memory.category === "GAMEDAY") return null;

  const subtitle = normalizeText(memory.subtitle);
  const location = memoryLocationLabel(memory);
  const headline = memoryHeadline(memory, lang);

  if (subtitle && subtitle !== headline) return subtitle;
  if (location && location !== headline) return location;
  return null;
}

export function memoryOccurredAt(memory: DisplayableMemory) {
  return memory.category === "GAMEDAY" ? memory.match?.playAt ?? null : memory.occurredAt;
}

export function toMemoryCardModel(
  memory: MemoryCardSource,
  lang: MemoriesLang = "en",
): MemoryCardModel {
  return {
    id: memory.id,
    lang,
    description: memory.description,
    rating: memory.rating,
    commentCount: memory._count?.comments ?? 0,
    profileHandle: memory.profile.handle,
    media: memory.media,
    category: memory.category,
    title: memory.title,
    subtitle: memory.subtitle,
    occurredAt: memory.occurredAt,
    locationName: memory.locationName,
    locationCity: memory.locationCity,
    locationCountry: memory.locationCountry,
    match: memory.match,
    headline: memoryHeadline(memory, lang),
    metaLabel: memoryCardMeta(memory, lang),
  };
}
