import { createTransport } from "nodemailer";
import type { NotificationType } from "@prisma/client";

import { prisma } from "@/lib/prisma";

type CreateNotificationInput = {
  recipientProfileId: string;
  actorProfileId: string;
  type: NotificationType;
  memoryId?: string | null;
  commentId?: string | null;
};

const emailServer = process.env.EMAIL_SERVER ?? "smtp://127.0.0.1:1025";
const emailFrom = process.env.EMAIL_FROM ?? "L'Aiguille <dev@localhost>";

function appUrl() {
  return (process.env.AUTH_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function actorName(notification: {
  actorProfile: { handle: string; displayName: string | null } | null;
}) {
  if (!notification.actorProfile) return "Quelqu'un";
  return notification.actorProfile.displayName ?? `@${notification.actorProfile.handle}`;
}

function notificationCopy(notification: {
  type: NotificationType;
  actorProfile: { handle: string; displayName: string | null } | null;
  memory: { id: string; title: string | null; description: string } | null;
  comment: { body: string } | null;
}) {
  const actor = actorName(notification);
  const memoryLabel = notification.memory?.title ?? notification.memory?.description.slice(0, 80) ?? "ton post";
  const commentLabel = notification.comment?.body.slice(0, 80) ?? "ton commentaire";

  if (notification.type === "LIKE") {
    if (notification.comment) {
      return {
        subject: `${actor} a aimé ton commentaire`,
        text: `${actor} a aimé ton commentaire: ${commentLabel}`,
      };
    }
    return {
      subject: `${actor} a aimé ton souvenir`,
      text: `${actor} a aimé ton souvenir: ${memoryLabel}`,
    };
  }

  if (notification.type === "COMMENT") {
    return {
      subject: `${actor} a commenté ton souvenir`,
      text: `${actor} a commenté ton souvenir: ${memoryLabel}`,
    };
  }

  return {
    subject: `${actor} te suit maintenant`,
    text: `${actor} te suit maintenant sur L'Aiguille.`,
  };
}

export async function createNotification(input: CreateNotificationInput) {
  if (input.recipientProfileId === input.actorProfileId) return null;

  const notification = await prisma.notification.create({
    data: {
      recipientProfileId: input.recipientProfileId,
      actorProfileId: input.actorProfileId,
      type: input.type,
      memoryId: input.memoryId ?? null,
      commentId: input.commentId ?? null,
    },
    include: {
      recipientProfile: {
        select: {
          user: { select: { email: true } },
        },
      },
      actorProfile: {
        select: {
          handle: true,
          displayName: true,
        },
      },
      memory: {
        select: {
          id: true,
          title: true,
          description: true,
        },
      },
      comment: {
        select: {
          body: true,
        },
      },
    },
  });

  const recipientEmail = notification.recipientProfile.user.email;
  if (!recipientEmail) return notification;

  const copy = notificationCopy(notification);
  const memoryUrl = notification.memory
    ? `${appUrl()}/memories/${notification.memory.id}#memory-comments`
    : `${appUrl()}/memories`;
  const transporter = createTransport(emailServer);

  try {
    await transporter.sendMail({
      from: emailFrom,
      to: recipientEmail,
      subject: copy.subject,
      text: `${copy.text}\n\nVoir l'activité: ${memoryUrl}`,
    });
    await prisma.notification.update({
      where: { id: notification.id },
      data: { emailedAt: new Date() },
      select: { id: true },
    });
  } catch (error) {
    console.error("[notification-email]", error);
  }

  return notification;
}
