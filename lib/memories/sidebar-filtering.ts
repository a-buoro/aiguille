import type { Competition } from "@prisma/client";

import { findHomeClubStadium } from "@/lib/football/club-stadiums";

type SidebarMatch = {
  competition: Competition;
  team1Name: string;
  team2Name: string;
  venue: string | null;
};

type SidebarFilterableMemory = {
  match: SidebarMatch | null;
  locationName?: string | null;
};

export function resolvedMemoryStadium(memory: SidebarFilterableMemory): string | null {
  if (memory.match) {
    return (
      memory.match.venue ??
      findHomeClubStadium({
        competition: memory.match.competition,
        teamName: memory.match.team1Name,
      })
    );
  }

  return memory.locationName ?? null;
}

export function matchesSidebarSelections(
  memory: SidebarFilterableMemory,
  filters: { teams: string[]; stadiums: string[] },
): boolean {
  const matchesTeam =
    filters.teams.length === 0 ||
    filters.teams.some(
      team => memory.match?.team1Name === team || memory.match?.team2Name === team,
    );

  if (!matchesTeam) return false;

  const stadium = resolvedMemoryStadium(memory);
  const matchesStadium =
    filters.stadiums.length === 0 ||
    filters.stadiums.some(
      selected => stadium === selected || memory.locationName === selected,
    );

  return matchesStadium;
}
