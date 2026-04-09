import type { OpenFootballFile } from "./openfootball-types";

const BASE =
  "https://raw.githubusercontent.com/openfootball/football.json/master";

export function ligue1Url(seasonLabel: string): string {
  return `${BASE}/${seasonLabel}/fr.1.json`;
}

export function championsLeagueUrl(seasonLabel: string): string {
  return `${BASE}/${seasonLabel}/uefa.cl.json`;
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
