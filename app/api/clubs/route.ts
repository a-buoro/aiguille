import { NextResponse } from "next/server";

import { requireDatabase } from "@/lib/database-unavailable-response";
import { listClubStadiums } from "@/lib/football/club-stadiums";
import {
  canonicalTeamText,
  canonicalTeamTokens,
  matchesTeamVariant,
} from "@/lib/football/team-name-match";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function aliasLooksLikeQuery(query: string, candidate: string) {
  if (matchesTeamVariant(query, candidate)) return true;

  const queryTokens = canonicalTeamTokens(query);
  const candidateTokens = canonicalTeamTokens(candidate);
  if (queryTokens.length === 0 || candidateTokens.length === 0) return false;

  const querySet = new Set(queryTokens);
  const candidateSet = new Set(candidateTokens);
  const overlap = [...candidateSet].filter(token => querySet.has(token)).length;

  // Generalized matching:
  // - Handles extra qualifiers in user input (e.g. "Juventus Turin" vs "Juventus FC")
  // - Keeps false positives low by requiring at least 2 matching tokens when possible.
  const candidateThreshold = Math.min(candidateSet.size, 2);
  const queryThreshold = Math.min(querySet.size, 2);

  return overlap >= candidateThreshold || overlap >= queryThreshold;
}

export async function GET(request: Request) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (q.length < 1) {
    return NextResponse.json({ clubs: [] as string[] });
  }

  const normalizedQ = q.toLowerCase();
  const uploadedEntries = listClubStadiums();
  const fromUploadedTable = uploadedEntries
    .filter(
      entry =>
        entry.club.toLowerCase().includes(normalizedQ) ||
        entry.aliases.some(
          alias =>
            alias.toLowerCase().includes(normalizedQ) ||
            aliasLooksLikeQuery(q, alias),
        ),
    )
    .map(entry => entry.club.trim())
    .filter(Boolean);

  const matches = await prisma.match.findMany({
    where: {
      OR: [
        { team1Name: { contains: q, mode: "insensitive" } },
        { team2Name: { contains: q, mode: "insensitive" } },
      ],
    },
    select: {
      team1Name: true,
      team2Name: true,
    },
    take: 80,
  });

  const fromOpenFootball = matches
    .flatMap(match => [match.team1Name, match.team2Name])
    .map(value => value.trim())
    .filter(Boolean)
    .filter(
      value =>
        value.toLowerCase().includes(normalizedQ) || aliasLooksLikeQuery(q, value),
    );

  const byCanonical = new Map<string, string>();
  for (const club of fromUploadedTable) {
    const key = canonicalTeamText(club);
    if (!key) continue;
    // Prefer uploaded canonical names for display.
    if (!byCanonical.has(key)) byCanonical.set(key, club);
  }
  for (const club of fromOpenFootball) {
    const key = canonicalTeamText(club);
    if (!key) continue;
    if (!byCanonical.has(key)) byCanonical.set(key, club);
  }

  const clubs = [...byCanonical.values()]
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
    .slice(0, 20);

  return NextResponse.json({ clubs });
}
