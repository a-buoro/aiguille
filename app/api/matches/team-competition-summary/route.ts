import type { Competition } from "@prisma/client";
import { NextResponse } from "next/server";

import { requireDatabase } from "@/lib/database-unavailable-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const COMPETITIONS: Competition[] = ["LIGUE_1", "CHAMPIONS_LEAGUE"];
const CLUB_GENERIC_TOKENS = new Set([
  "fc",
  "cf",
  "sc",
  "ac",
  "rc",
  "afc",
  "as",
  "ogc",
  "osc",
  "estac",
  "racing",
  "club",
  "olympique",
  "stade",
  "de",
  "alsace",
]);
const TOKEN_EXPANSIONS: Record<string, string[]> = {
  psg: ["paris", "saint", "germain"],
  sg: ["saint", "germain"],
  asm: ["monaco"],
  losc: ["lille"],
  om: ["marseille"],
  ol: ["lyonnais"],
};

function canonicalTeamTokens(value: string): string[] {
  return value
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .flatMap(token => TOKEN_EXPANSIONS[token] ?? [token])
    .filter(token => !CLUB_GENERIC_TOKENS.has(token) && !/^\d+$/.test(token));
}

function canonicalTeamText(value: string): string {
  return canonicalTeamTokens(value).join(" ");
}

function longestSearchToken(value: string): string {
  const tokens = canonicalTeamTokens(value);
  return [...tokens].sort((a, b) => b.length - a.length)[0] ?? value.trim();
}

function matchesTeamVariant(query: string, candidate: string): boolean {
  const queryTokens = canonicalTeamTokens(query);
  const candidateTokens = canonicalTeamTokens(candidate);

  if (queryTokens.length === 0 || candidateTokens.length === 0) return false;

  const queryText = canonicalTeamText(query);
  const candidateText = canonicalTeamText(candidate);
  const queryCompact = queryTokens.join("");
  const candidateCompact = candidateTokens.join("");

  if (queryText === candidateText || queryCompact === candidateCompact) {
    return true;
  }

  return false;
}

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
