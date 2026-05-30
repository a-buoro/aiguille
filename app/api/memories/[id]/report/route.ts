import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{ id: string }>;
};

function parseReason(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > 200) return null;
  return trimmed;
}

export async function POST(request: Request, context: Context) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const session = await auth();
  const reporterProfile = session?.user?.id
    ? await prisma.profile.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
    : null;

  const limited = enforceRateLimit({
    req: request,
    scope: "memory:report",
    identifier: reporterProfile?.id ?? null,
    limit: 15,
    windowMs: 60_000,
  });
  if (limited) return limited;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const reason = parseReason((payload as { reason?: unknown } | null)?.reason);
  if (!reason) {
    return NextResponse.json({ error: "invalid_reason" }, { status: 400 });
  }

  const { id } = await context.params;
  const memory = await prisma.memory.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!memory) {
    return NextResponse.json({ error: "memory_not_found" }, { status: 404 });
  }

  await prisma.memoryReport.create({
    data: {
      memoryId: memory.id,
      reporterProfileId: reporterProfile?.id ?? null,
      reason,
    },
  });

  return NextResponse.json({ ok: true });
}
