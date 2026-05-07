import { NextResponse } from "next/server";

import { requireSessionProfile } from "@/lib/auth/require-session-profile";
import { requireDatabase } from "@/lib/database-unavailable-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function serializeNotification(notification: {
  id: string;
  type: "LIKE" | "COMMENT" | "FOLLOW";
  readAt: Date | null;
  createdAt: Date;
  actorProfile: { handle: string; displayName: string | null } | null;
  memory: { id: string; title: string | null; description: string } | null;
  comment: { body: string } | null;
}) {
  const actorLabel = notification.actorProfile
    ? notification.actorProfile.displayName ?? `@${notification.actorProfile.handle}`
    : "Quelqu'un";

  return {
    id: notification.id,
    type: notification.type,
    read: Boolean(notification.readAt),
    createdAt: notification.createdAt.toISOString(),
    actor: notification.actorProfile
      ? {
          handle: notification.actorProfile.handle,
          displayName: actorLabel,
        }
      : null,
    memory: notification.memory
      ? {
          id: notification.memory.id,
          title: notification.memory.title ?? notification.memory.description.slice(0, 80),
        }
      : null,
    comment: notification.comment ? { body: notification.comment.body } : null,
  };
}

export async function GET() {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  const notifications = await prisma.notification.findMany({
    where: { recipientProfileId: authResult.profile.id },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      id: true,
      type: true,
      readAt: true,
      createdAt: true,
      actorProfile: { select: { handle: true, displayName: true } },
      memory: { select: { id: true, title: true, description: true } },
      comment: { select: { body: true } },
    },
  });
  const unreadCount = notifications.filter(notification => !notification.readAt).length;

  return NextResponse.json({
    notifications: notifications.map(serializeNotification),
    unreadCount,
  });
}

export async function PATCH() {
  const unavailable = requireDatabase();
  if (unavailable) return unavailable;

  const authResult = await requireSessionProfile();
  if ("response" in authResult) return authResult.response;

  await prisma.notification.updateMany({
    where: {
      recipientProfileId: authResult.profile.id,
      readAt: null,
    },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
