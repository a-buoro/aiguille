import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { getFeedPage } from "@/lib/feed/query";
import { parseMemoryFilters } from "@/lib/memories/filters";
import { getMemoriesLang } from "@/lib/memories/lang";
import { toMemoryCardModel } from "@/lib/memories/presentation";

export const dynamic = "force-dynamic";

function parseLimit(raw: string | null): number {
  if (!raw) return 20;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 20;
  return Math.min(50, Math.max(1, Math.floor(parsed)));
}

export async function GET(request: Request) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const cursor = url.searchParams.get("cursor");
  const limit = parseLimit(url.searchParams.get("limit"));
  const eventId = url.searchParams.get("eventId");
  const userId = url.searchParams.get("userId");
  const filters = parseMemoryFilters(url.searchParams);
  const lang = getMemoriesLang(Object.fromEntries(url.searchParams.entries()));

  const { items, nextCursor, hasNextPage } = await getFeedPage({
    filters,
    viewerUserId: session.user.id,
    eventId,
    userId,
    cursor,
    limit,
  });

  return NextResponse.json({
    items: items.map(item => toMemoryCardModel(item, lang)),
    nextCursor,
    hasNextPage,
  });
}
