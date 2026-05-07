import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { refreshFeedScores } from "@/lib/feed/worker";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{ handle: string }>;
};

async function resolveTarget(handle: string) {
  return prisma.profile.findUnique({
    where: { handle },
    select: { id: true, handle: true },
  });
}

export async function POST(_: Request, context: Context) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const { handle } = await context.params;
  const target = await resolveTarget(handle);
  if (!target) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (target.id === authResult.profile.id) {
    return NextResponse.json({ error: "cannot_follow_self" }, { status: 400 });
  }

  const existingFollow = await prisma.follow.findUnique({
    where: {
      followerProfileId_followingProfileId: {
        followerProfileId: authResult.profile.id,
        followingProfileId: target.id,
      },
    },
  });

  if (!existingFollow) {
    await prisma.follow.create({
      data: {
        followerProfileId: authResult.profile.id,
        followingProfileId: target.id,
      },
    });
    void createNotification({
      recipientProfileId: target.id,
      actorProfileId: authResult.profile.id,
      type: "FOLLOW",
    }).catch(error => {
      console.error("[follow-notification]", error);
    });
  }

  void refreshFeedScores(authResult.profile.userId).catch(error => {
    console.error("[follow-refresh-feed]", error);
  });

  return NextResponse.json({ ok: true, following: true });
}

export async function DELETE(_: Request, context: Context) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const { handle } = await context.params;
  const target = await resolveTarget(handle);
  if (!target) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (target.id === authResult.profile.id) {
    return NextResponse.json({ error: "cannot_follow_self" }, { status: 400 });
  }

  await prisma.follow.deleteMany({
    where: {
      followerProfileId: authResult.profile.id,
      followingProfileId: target.id,
    },
  });
  void refreshFeedScores(authResult.profile.userId).catch(error => {
    console.error("[follow-refresh-feed]", error);
  });

  return NextResponse.json({ ok: true, following: false });
}
