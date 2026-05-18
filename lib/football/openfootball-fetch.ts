import type { OpenFootballFile } from "./openfootball-types";
import {
  OPENFOOTBALL_PATH_BY_COMPETITION,
  type SupportedCompetition,
} from "./competitions";

const BASE =
  "https://raw.githubusercontent.com/openfootball/football.json/master";

export function competitionUrl(
  competition: SupportedCompetition,
  seasonLabel: string,
): string {
  return `${BASE}/${seasonLabel}/${OPENFOOTBALL_PATH_BY_COMPETITION[competition]}.json`;
}

export async function fetchOpenFootballJson(
  url: string,
): Promise<OpenFootballFile | null> {
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`OpenFootball fetch failed ${res.status}: ${url}`);
  }
  return (await res.json()) as OpenFootballFile;
}
