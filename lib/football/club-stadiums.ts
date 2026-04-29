import type { Competition } from "@prisma/client";

import rawClubStadiums from "@/data/club-stadiums.json";

import { matchesTeamVariant } from "./team-name-match";

export type ClubStadiumEntry = {
  club: string;
  stadium: string;
  sourceLeague: string;
  countryOrLeague: string | null;
  aliases: string[];
  competitions: Competition[];
};

const clubStadiums = rawClubStadiums as ClubStadiumEntry[];

export function findHomeClubStadium(input: {
  competition: Competition | null | undefined;
  teamName: string | null | undefined;
}): string | null {
  const teamName = input.teamName?.trim();
  if (!teamName || !input.competition) return null;

  const exact = clubStadiums.find(
    entry =>
      entry.competitions.includes(input.competition!) &&
      entry.aliases.some(alias => alias.toLowerCase() === teamName.toLowerCase()),
  );

  if (exact) return exact.stadium;

  const matched = clubStadiums.find(
    entry =>
      entry.competitions.includes(input.competition!) &&
      entry.aliases.some(alias => matchesTeamVariant(teamName, alias)),
  );

  return matched?.stadium ?? null;
}

export function listClubStadiums() {
  return clubStadiums;
}
