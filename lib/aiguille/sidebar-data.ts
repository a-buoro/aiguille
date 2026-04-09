import { prisma } from "@/lib/prisma";

const PLACEHOLDER_RUGBY = [
  "Stade Français",
  "Limoux XIII",
  "Bayonne",
  "Super League XIII",
];

const PLACEHOLDER_STADIUMS = [
  "Juventus Stadium",
  "Camp Nou",
  "Parc des Princes",
  "Old Trafford",
  "Allianz Arena",
  "San Siro",
  "Stade de France",
];

export async function getSidebarContext(userId: string | null | undefined) {
  const footballTeams: string[] = [];
  if (userId) {
    const profile = await prisma.profile.findUnique({
      where: { userId },
      include: {
        memories: {
          take: 16,
          orderBy: { createdAt: "desc" },
          include: {
            match: { select: { team1Name: true, team2Name: true } },
          },
        },
      },
    });
    if (profile) {
      const seen = new Set<string>();
      outer: for (const mem of profile.memories) {
        for (const name of [mem.match.team1Name, mem.match.team2Name]) {
          if (seen.has(name)) continue;
          seen.add(name);
          footballTeams.push(name);
          if (footballTeams.length >= 10) break outer;
        }
      }
    }
  }

  return {
    footballTeams:
      footballTeams.length > 0
        ? footballTeams
        : [
            "Paris SG",
            "Olympique Lyonnais",
            "Olympique Marseille",
            "AS Monaco",
            "LOSC",
          ],
    rugbyTeams: PLACEHOLDER_RUGBY,
    stadiums: PLACEHOLDER_STADIUMS,
  };
}

export function placeholderSidebar() {
  return {
    footballTeams: [
      "Juventus Turin",
      "Toulouse FC",
      "Paris SG",
      "Olympique Lyonnais",
      "Hertha Berlin",
      "Fiorentina",
      "Man City",
      "Limoux FC",
    ],
    rugbyTeams: PLACEHOLDER_RUGBY,
    stadiums: PLACEHOLDER_STADIUMS,
  };
}
