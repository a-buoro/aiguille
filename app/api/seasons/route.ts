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
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const url = new URL(req.url);
  const competition = parseCompetition(url.searchParams.get("competition"));

  const rows = await prisma.match.findMany({
    where: competition ? { competition } : undefined,
    distinct: ["seasonLabel"],
    select: { seasonLabel: true },
    orderBy: { seasonLabel: "desc" },
    take: 60,
  });
  const seasons = rows.map(r => r.seasonLabel);
  return NextResponse.json({ seasons });
}
