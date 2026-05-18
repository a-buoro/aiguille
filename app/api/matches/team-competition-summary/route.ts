import type { Competition } from "@prisma/client";
import { NextResponse } from "next/server";

import { requireDatabase } from "@/lib/database-unavailable-response";
import { SUPPORTED_COMPETITIONS } from "@/lib/football/competitions";
import {
  longestSearchToken,
  matchesTeamVariant,
} from "@/lib/football/team-name-match";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const COMPETITIONS: Competition[] = [...SUPPORTED_COMPETITIONS];
export async function GET(req: Request) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const url = new URL(req.url);
  const team = (url.searchParams.get("team") ?? "").trim();

  if (team.length < 2) {
    return NextResponse.json({ competitions: [] satisfies Competition[] });
  }

  const probe = longestSearchToken(team);
  const where = {
    OR: [
      { team1Name: { contains: probe, mode: "insensitive" as const } },
      { team2Name: { contains: probe, mode: "insensitive" as const } },
    ],
  };

  const rows = await prisma.match.findMany({
    where,
    select: { competition: true, team1Name: true, team2Name: true },
  });

  const competitions = [...new Set(
    rows
      .filter(
        row =>
          matchesTeamVariant(team, row.team1Name) ||
          matchesTeamVariant(team, row.team2Name),
      )
      .map(row => row.competition)
      .filter((competition): competition is Competition =>
        COMPETITIONS.includes(competition),
      ),
  )];

  return NextResponse.json({ competitions });
}
