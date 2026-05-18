import type { Competition } from "@prisma/client";
import { NextResponse } from "next/server";

import { requireDatabase } from "@/lib/database-unavailable-response";
import {
  SUPPORTED_COMPETITIONS,
  isSupportedCompetition,
} from "@/lib/football/competitions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const COMPETITIONS: Competition[] = [...SUPPORTED_COMPETITIONS];

function parseCompetition(v: string | null): Competition | undefined {
  if (!v) return undefined;
  return isSupportedCompetition(v) ? (v as Competition) : undefined;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const season = (url.searchParams.get("season") ?? "").trim();
  const competition = parseCompetition(url.searchParams.get("competition"));
  const includeAll = url.searchParams.get("mode") === "browse";
  const take = Math.min(
    50,
    Math.max(1, Number(url.searchParams.get("limit") ?? "25") || 25),
  );

  if (!includeAll && q.length < 2) {
    return NextResponse.json({
      matches: [],
      message: "Type at least 2 characters to search teams.",
    });
  }

  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const where = {
    AND: [
      ...(q.length >= 2
        ? [
            {
              OR: [
                { team1Name: { contains: q, mode: "insensitive" as const } },
                { team2Name: { contains: q, mode: "insensitive" as const } },
              ],
            },
          ]
        : []),
      ...(competition ? [{ competition }] : []),
      ...(season ? [{ seasonLabel: season }] : []),
    ],
  };

  const matches = await prisma.match.findMany({
    where,
    orderBy: { playAt: "desc" },
    take,
    select: {
      id: true,
      competition: true,
      seasonLabel: true,
      playAt: true,
      team1Name: true,
      team2Name: true,
      score1: true,
      score2: true,
      roundTitle: true,
    },
  });

  return NextResponse.json({ matches });
}
