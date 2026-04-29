import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const { id } = await context.params;
  const existing = await prisma.memoryLike.findUnique({
    where: {
      profileId_memoryId: {
        profileId: authResult.profile.id,
        memoryId: id,
      },
    },
    select: { id: true },
  });

  if (existing) {
    const [, memory] = await prisma.$transaction([
      prisma.memoryLike.delete({
        where: {
          profileId_memoryId: {
            profileId: authResult.profile.id,
            memoryId: id,
          },
        },
      }),
      prisma.memory.update({
        where: { id },
        data: { likeCount: { decrement: 1 } },
        select: { likeCount: true },
      }),
    ]);
    return NextResponse.json({ liked: false, likeCount: Math.max(0, memory.likeCount) });
  }

  const [, memory] = await prisma.$transaction([
    prisma.memoryLike.create({
      data: {
        profileId: authResult.profile.id,
        memoryId: id,
      },
      select: { id: true },
    }),
    prisma.memory.update({
      where: { id },
      data: { likeCount: { increment: 1 } },
      select: { likeCount: true },
    }),
  ]);
  return NextResponse.json({ liked: true, likeCount: memory.likeCount });
}
