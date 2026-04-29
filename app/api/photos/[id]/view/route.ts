import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function oneHourAgo() {
  return new Date(Date.now() - 60 * 60 * 1000);
}

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const { id } = await context.params;
  const session = await auth();
  const profile = session?.user?.id
    ? await prisma.profile.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
    : null;

  try {
    if (profile) {
      const alreadyCounted = await prisma.memoryView.findFirst({
        where: {
          memoryId: id,
          profileId: profile.id,
          viewedAt: { gt: oneHourAgo() },
        },
        select: { id: true },
      });
      if (alreadyCounted) {
        return NextResponse.json({ ok: true });
      }
    }

    await prisma.memoryView.create({
      data: {
        memoryId: id,
        profileId: profile?.id ?? null,
      },
      select: { id: true },
    });

    await prisma.$executeRaw`UPDATE "Memory" SET "viewCount" = "viewCount" + 1 WHERE "id" = ${id}`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
