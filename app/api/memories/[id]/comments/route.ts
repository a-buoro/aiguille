import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{ id: string }>;
};

function serializeComment(comment: {
  id: string;
  body: string;
  likeCount: number;
  createdAt: Date;
  likes?: Array<{ profileId: string }>;
  profile: {
    handle: string;
    displayName: string | null;
    user: { image: string | null };
  };
}, viewerProfileId?: string | null) {
  return {
    id: comment.id,
    body: comment.body,
    likeCount: comment.likeCount,
    likedByViewer: viewerProfileId
      ? (comment.likes ?? []).some(like => like.profileId === viewerProfileId)
      : false,
    createdAt: comment.createdAt.toISOString(),
    author: {
      handle: comment.profile.handle,
      displayName: comment.profile.displayName ?? `@${comment.profile.handle}`,
      image: comment.profile.user.image,
    },
  };
}

function parseCommentBody(value: unknown) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > 800) return null;
  return trimmed;
}

export async function GET(_: Request, context: Context) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const { id } = await context.params;
  const memory = await prisma.memory.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!memory) {
    return NextResponse.json({ error: "memory_not_found" }, { status: 404 });
  }

  const comments = await prisma.memoryComment.findMany({
    where: { memoryId: id },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: {
      id: true,
      body: true,
      likeCount: true,
      createdAt: true,
      likes: {
        select: {
          profileId: true,
        },
      },
      profile: {
        select: {
          handle: true,
          displayName: true,
          user: { select: { image: true } },
        },
      },
    },
  });

  return NextResponse.json({ comments: comments.map(comment => serializeComment(comment)) });
}

export async function POST(request: Request, context: Context) {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const limited = enforceRateLimit({
    req: request,
    scope: "comment:create",
    identifier: authResult.profile.id,
    limit: 20,
    windowMs: 60_000,
  });
  if (limited) return limited;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const body = parseCommentBody((payload as { body?: unknown } | null)?.body);
  if (!body) {
    return NextResponse.json({ error: "invalid_comment" }, { status: 400 });
  }

  const { id } = await context.params;
  const memory = await prisma.memory.findUnique({
    where: { id },
    select: {
      id: true,
      profileId: true,
    },
  });

  if (!memory) {
    return NextResponse.json({ error: "memory_not_found" }, { status: 404 });
  }

  const comment = await prisma.memoryComment.create({
    data: {
      memoryId: memory.id,
      profileId: authResult.profile.id,
      body,
    },
    select: {
      id: true,
      body: true,
      likeCount: true,
      createdAt: true,
      profile: {
        select: {
          handle: true,
          displayName: true,
          user: { select: { image: true } },
        },
      },
    },
  });

  void createNotification({
    recipientProfileId: memory.profileId,
    actorProfileId: authResult.profile.id,
    type: "COMMENT",
    memoryId: memory.id,
    commentId: comment.id,
  }).catch(error => {
    console.error("[comment-notification]", error);
  });

  return NextResponse.json({ comment: serializeComment(comment) }, { status: 201 });
}
