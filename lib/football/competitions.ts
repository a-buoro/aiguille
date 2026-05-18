import type { MemoriesLang } from "@/lib/memories/lang";

export const SUPPORTED_COMPETITIONS = [
  "LIGUE_1",
  "CHAMPIONS_LEAGUE",
  "LA_LIGA",
  "PREMIER_LEAGUE",
  "SERIE_A",
  "BUNDESLIGA",
] as const;

export type SupportedCompetition = (typeof SUPPORTED_COMPETITIONS)[number];

export function isSupportedCompetition(value: string): value is SupportedCompetition {
  return SUPPORTED_COMPETITIONS.includes(value as SupportedCompetition);
}

export function competitionLabel(
  competition: SupportedCompetition,
  lang: MemoriesLang = "en",
) {
  switch (competition) {
    case "LIGUE_1":
      return "Ligue 1";
    case "CHAMPIONS_LEAGUE":
      return lang === "fr" ? "Ligue des champions" : "Champions League";
    case "LA_LIGA":
      return "La Liga";
    case "PREMIER_LEAGUE":
      return "Premier League";
    case "SERIE_A":
      return "Serie A";
    case "BUNDESLIGA":
      return "Bundesliga";
  }
}

export const OPENFOOTBALL_PATH_BY_COMPETITION: Record<SupportedCompetition, string> = {
  LIGUE_1: "fr.1",
  CHAMPIONS_LEAGUE: "uefa.cl",
  LA_LIGA: "es.1",
  PREMIER_LEAGUE: "en.1",
  SERIE_A: "it.1",
  BUNDESLIGA: "de.1",
};

export const DOMESTIC_COMPETITION_BY_SOURCE_LEAGUE: Record<string, SupportedCompetition> = {
  "Ligue 1": "LIGUE_1",
  "La Liga": "LA_LIGA",
  "Premier League": "PREMIER_LEAGUE",
  "Serie A": "SERIE_A",
  Bundesliga: "BUNDESLIGA",
};
