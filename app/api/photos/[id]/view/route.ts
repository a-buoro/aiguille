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

  if (!profile) {
    return NextResponse.json({ ok: true, counted: false });
  }

  try {
    const alreadyCounted = await prisma.memoryView.findFirst({
      where: {
        memoryId: id,
        profileId: profile.id,
        viewedAt: { gt: oneHourAgo() },
      },
      select: { id: true },
    });
    if (alreadyCounted) {
      return NextResponse.json({ ok: true, counted: false });
    }

    const memory = await prisma.memory.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!memory) {
      return NextResponse.json({ error: "memory_not_found" }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.memoryView.create({
        data: {
          memoryId: id,
          profileId: profile.id,
        },
        select: { id: true },
      }),
      prisma.memory.update({
        where: { id },
        data: { viewCount: { increment: 1 } },
        select: { id: true },
      }),
    ]);

    return NextResponse.json({ ok: true, counted: true });
  } catch (error) {
    console.error("Could not record memory view", error);
    return NextResponse.json({ error: "could_not_record_view" }, { status: 500 });
  }
}
