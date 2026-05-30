import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const limited = enforceRateLimit({
    req: request,
    scope: "like:toggle",
    identifier: authResult.profile.id,
    limit: 80,
    windowMs: 60_000,
  });
  if (limited) return limited;

  const { id } = await context.params;
  const targetMemory = await prisma.memory.findUnique({
    where: { id },
    select: { id: true, profileId: true },
  });

  if (!targetMemory) {
    return NextResponse.json({ error: "memory_not_found" }, { status: 404 });
  }

  const existing = await prisma.memoryLike.findUnique({
    where: {
      profileId_memoryId: {
        profileId: authResult.profile.id,
        memoryId: targetMemory.id,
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
            memoryId: targetMemory.id,
          },
        },
      }),
      prisma.memory.update({
        where: { id: targetMemory.id },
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
        memoryId: targetMemory.id,
      },
      select: { id: true },
    }),
    prisma.memory.update({
      where: { id: targetMemory.id },
      data: { likeCount: { increment: 1 } },
      select: { likeCount: true },
    }),
  ]);
  void createNotification({
    recipientProfileId: targetMemory.profileId,
    actorProfileId: authResult.profile.id,
    type: "LIKE",
    memoryId: targetMemory.id,
  }).catch(error => {
    console.error("[like-notification]", error);
  });
  return NextResponse.json({ liked: true, likeCount: memory.likeCount });
}
