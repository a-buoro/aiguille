import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { createNotification } from "@/lib/notifications";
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
  const targetComment = await prisma.memoryComment.findUnique({
    where: { id },
    select: {
      id: true,
      memoryId: true,
      profileId: true,
    },
  });

  if (!targetComment) {
    return NextResponse.json({ error: "comment_not_found" }, { status: 404 });
  }

  const existing = await prisma.memoryCommentLike.findUnique({
    where: {
      profileId_commentId: {
        profileId: authResult.profile.id,
        commentId: targetComment.id,
      },
    },
    select: { id: true },
  });

  if (existing) {
    const [, comment] = await prisma.$transaction([
      prisma.memoryCommentLike.delete({
        where: {
          profileId_commentId: {
            profileId: authResult.profile.id,
            commentId: targetComment.id,
          },
        },
      }),
      prisma.memoryComment.update({
        where: { id: targetComment.id },
        data: { likeCount: { decrement: 1 } },
        select: { likeCount: true },
      }),
    ]);

    return NextResponse.json({
      liked: false,
      likeCount: Math.max(0, comment.likeCount),
    });
  }

  const [, comment] = await prisma.$transaction([
    prisma.memoryCommentLike.create({
      data: {
        profileId: authResult.profile.id,
        commentId: targetComment.id,
      },
      select: { id: true },
    }),
    prisma.memoryComment.update({
      where: { id: targetComment.id },
      data: { likeCount: { increment: 1 } },
      select: { likeCount: true },
    }),
  ]);

  void createNotification({
    recipientProfileId: targetComment.profileId,
    actorProfileId: authResult.profile.id,
    type: "LIKE",
    memoryId: targetComment.memoryId,
    commentId: targetComment.id,
  }).catch(error => {
    console.error("[comment-like-notification]", error);
  });

  return NextResponse.json({ liked: true, likeCount: comment.likeCount });
}
