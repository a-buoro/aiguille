import { findHomeClubStadium } from "@/lib/football/club-stadiums";
import { prisma } from "@/lib/prisma";

const PLACEHOLDER_RUGBY = [
  "Stade Français",
  "Limoux XIII",
  "Bayonne",
  "Super League XIII",
];

export async function getSidebarContext(userId: string | null | undefined) {
  if (!userId) {
    return placeholderSidebar();
  }

  const memories = await prisma.memory.findMany({
    where: {
      profile: { userId },
    },
    take: 200,
    orderBy: { createdAt: "desc" },
    include: {
      match: {
        select: {
          competition: true,
          team1Name: true,
          team2Name: true,
          venue: true,
        },
      },
    },
  });

  const teams = new Set<string>();
  const stadiums = new Set<string>();

  for (const memory of memories) {
    if (memory.match) {
      teams.add(memory.match.team1Name);
      teams.add(memory.match.team2Name);
      const stadium =
        memory.match.venue ??
        findHomeClubStadium({
          competition: memory.match.competition,
          teamName: memory.match.team1Name,
        });
      if (stadium) stadiums.add(stadium);
    }
    if (memory.locationName) stadiums.add(memory.locationName);
  }

  return {
    footballTeams: [...teams].sort((a, b) => a.localeCompare(b)),
    rugbyTeams: PLACEHOLDER_RUGBY,
    stadiums: [...stadiums].sort((a, b) => a.localeCompare(b)),
  };
}

export function placeholderSidebar() {
  return {
    footballTeams: [],
    rugbyTeams: PLACEHOLDER_RUGBY,
    stadiums: [],
  };
}
