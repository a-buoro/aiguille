import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{ id: string }>;
};

export async function POST(_: Request, context: Context) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const { id } = await context.params;
  const memory = await prisma.memory.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!memory) {
    return NextResponse.json({ error: "memory_not_found" }, { status: 404 });
  }

  const where = {
    profileId_memoryId: {
      profileId: authResult.profile.id,
      memoryId: memory.id,
    },
  };
  const existing = await prisma.memoryRepost.findUnique({
    where,
    select: { id: true },
  });

  if (existing) {
    await prisma.memoryRepost.delete({ where });
    return NextResponse.json({ reposted: false });
  }

  await prisma.memoryRepost.create({
    data: {
      profileId: authResult.profile.id,
      memoryId: memory.id,
    },
    select: { id: true },
  });

  return NextResponse.json({ reposted: true });
}
