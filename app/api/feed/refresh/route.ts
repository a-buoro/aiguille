import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { refreshFeedScores } from "@/lib/feed/worker";

export const dynamic = "force-dynamic";

export async function POST() {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  await refreshFeedScores(session.user.id);
  return NextResponse.json({ ok: true });
}
