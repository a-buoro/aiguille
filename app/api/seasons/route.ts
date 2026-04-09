import { NextResponse } from "next/server";

import { requireDatabase } from "@/lib/database-unavailable-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const rows = await prisma.match.findMany({
    distinct: ["seasonLabel"],
    select: { seasonLabel: true },
    orderBy: { seasonLabel: "desc" },
    take: 60,
  });
  const seasons = rows.map(r => r.seasonLabel);
  return NextResponse.json({ seasons });
}
