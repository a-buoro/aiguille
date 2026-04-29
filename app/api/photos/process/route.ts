import { NextResponse } from "next/server";

import { requireDatabase } from "@/lib/database-unavailable-response";
import { processPendingPhotoJobs } from "@/lib/photo-jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function isAuthorized(request: Request): boolean {
  if (request.headers.get("x-vercel-cron") === "1") {
    return true;
  }

  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return false;

  const token = auth.slice("Bearer ".length).trim();
  if (!token) return false;

  const configuredSecrets = [
    process.env.PROCESS_SECRET?.trim(),
    process.env.CRON_SECRET?.trim(),
  ].filter((value): value is string => Boolean(value));

  if (configuredSecrets.length === 0) return false;

  return configuredSecrets.includes(token);
}

async function run(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const results = await processPendingPhotoJobs();

  return NextResponse.json({
    ok: true,
    processed: results.length,
    results,
  });
}

export async function GET(request: Request) {
  return run(request);
}

export async function POST(request: Request) {
  return run(request);
}
