import { NextResponse } from "next/server";

import { requireDatabase } from "@/lib/database-unavailable-response";
import { allSeasonLabelsFrom2010, recentSeasonLabels } from "@/lib/football/seasons";
import { syncFootballMatches } from "@/lib/football/sync-matches";
import { isAuthorizedInternalRequest } from "@/lib/security/internal-request";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function isAuthorized(request: Request): boolean {
  return isAuthorizedInternalRequest(request, {
    secrets: [process.env.CRON_SECRET],
    allowVercelCronHeaderInDevelopment: true,
  });
}

async function runSync(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const url = new URL(request.url);
  const mode = url.searchParams.get("mode") ?? "incremental";
  const seasonLabels =
    mode === "full"
      ? allSeasonLabelsFrom2010()
      : recentSeasonLabels(3);

  const results = await syncFootballMatches({ seasonLabels });

  const upserted = results.reduce((a, r) => a + r.upserted, 0);
  const errors = results.filter(r => r.error).map(r => r.error);

  return NextResponse.json({
    ok: errors.length === 0,
    mode,
    seasons: seasonLabels,
    upserted,
    results,
    errors: errors.length ? errors : undefined,
  });
}

/** Vercel Cron calls this path with GET. */
export async function GET(request: Request) {
  return runSync(request);
}

/** Manual trigger: `curl -X POST -H "Authorization: Bearer $CRON_SECRET" ...` */
export async function POST(request: Request) {
  return runSync(request);
}
