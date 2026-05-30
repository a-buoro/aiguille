"use server";

import { ReportStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { getAdminSession } from "@/lib/auth/admin";
import { prisma } from "@/lib/prisma";
import { deletePhotoObjects } from "@/lib/r2";

function parseStatus(value: FormDataEntryValue | null): ReportStatus | null {
  if (
    value === ReportStatus.PENDING ||
    value === ReportStatus.REVIEWED ||
    value === ReportStatus.DISMISSED ||
    value === ReportStatus.ACTIONED
  ) {
    return value;
  }
  return null;
}

export async function updateReportStatus(formData: FormData) {
  const session = await getAdminSession();
  if (!session) throw new Error("forbidden");

  const reportId = String(formData.get("reportId") ?? "").trim();
  const status = parseStatus(formData.get("status"));
  if (!reportId || !status) throw new Error("invalid_input");

  await prisma.memoryReport.update({
    where: { id: reportId },
    data: {
      status,
      reviewedAt: status === ReportStatus.PENDING ? null : new Date(),
    },
  });

  revalidatePath("/admin/moderation");
}

export async function dismissAllForMemory(formData: FormData) {
  const session = await getAdminSession();
  if (!session) throw new Error("forbidden");

  const memoryId = String(formData.get("memoryId") ?? "").trim();
  if (!memoryId) throw new Error("invalid_input");

  await prisma.memoryReport.updateMany({
    where: { memoryId, status: ReportStatus.PENDING },
    data: { status: ReportStatus.DISMISSED, reviewedAt: new Date() },
  });

  revalidatePath("/admin/moderation");
}

export async function deleteReportedMemory(formData: FormData) {
  const session = await getAdminSession();
  if (!session) throw new Error("forbidden");

  const memoryId = String(formData.get("memoryId") ?? "").trim();
  if (!memoryId) throw new Error("invalid_input");

  const memory = await prisma.memory.findUnique({
    where: { id: memoryId },
    select: {
      id: true,
      media: { select: { id: true, originalKey: true } },
    },
  });

  if (memory) {
    // Reports cascade-delete with the memory, so the queue clears automatically.
    await prisma.memory.delete({ where: { id: memory.id } });
    await Promise.all(
      memory.media.map(media =>
        deletePhotoObjects({ photoId: media.id, originalKey: media.originalKey }),
      ),
    );
  }

  revalidatePath("/admin/moderation");
}
