import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { buildMemoryWhere, parseMemoryFilters } from "@/lib/memories/filters";
import {
  resolvedMemoryStadium,
} from "@/lib/memories/sidebar-filtering";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const PLACEHOLDER_RUGBY = [
  "Stade Français",
  "Limoux XIII",
  "Bayonne",
  "Super League XIII",
];

function monthLabel(ym: string, lang: "en" | "fr") {
  if (!/^\d{4}-\d{2}$/.test(ym)) return ym;
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1));
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    month: "long",
    year: "numeric",
  }).format(d);
}

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({
      footballTeams: [],
      rugbyTeams: PLACEHOLDER_RUGBY,
      stadiums: [],
      coUsers: [],
      dates: [],
    });
  }

  const url = new URL(req.url);
  const filters = parseMemoryFilters(url.searchParams);
  const where = buildMemoryWhere(filters);

  const memories = await prisma.memory.findMany({
    where: {
      AND: [where, { profile: { userId: session.user.id } }],
    },
    include: {
      match: {
        select: {
          competition: true,
          team1Name: true,
          team2Name: true,
          venue: true,
          playAt: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const teams = new Set<string>();
  const stadiums = new Set<string>();
  const dates = new Set<string>();

  for (const m of memories) {
    if (m.match) {
      teams.add(m.match.team1Name);
      teams.add(m.match.team2Name);
      const stadium = resolvedMemoryStadium(m);
      if (stadium) stadiums.add(stadium);
      dates.add(m.match.playAt.toISOString().slice(0, 7));
    }
    if (m.locationName) stadiums.add(m.locationName);
    if (m.occurredAt) dates.add(m.occurredAt.toISOString().slice(0, 7));
  }

  const sortedDates = [...dates].sort((a, b) => b.localeCompare(a));
  return NextResponse.json({
    footballTeams: [...teams].sort((a, b) => a.localeCompare(b)),
    rugbyTeams: PLACEHOLDER_RUGBY,
    stadiums: [...stadiums].sort((a, b) => a.localeCompare(b)),
    coUsers: [],
    dates: sortedDates.map(value => ({
      value,
      label: monthLabel(value, filters.lang),
    })),
  });
}

