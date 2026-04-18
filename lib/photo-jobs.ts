import { JobStatus } from "@prisma/client";

import { processImage } from "@/lib/image-processing";
import {
  PHOTO_PROCESS_BATCH_SIZE,
  photoErrorMessage,
} from "@/lib/photos";
import { prisma } from "@/lib/prisma";

export type ProcessPhotoJobResult = {
  jobId: string | null;
  photoId: string;
  status: "DONE" | "FAILED" | "SKIPPED";
  error?: string;
};

export async function processPhotoJobByMediaId(
  photoId: string,
): Promise<ProcessPhotoJobResult> {
  const job = await prisma.imageJob.findUnique({
    where: { memoryMediaId: photoId },
    include: {
      memoryMedia: {
        select: {
          id: true,
          originalKey: true,
        },
      },
    },
  });

  if (!job) {
    return {
      jobId: null,
      photoId,
      status: "SKIPPED",
      error: "photo_job_not_found",
    };
  }

  const claim = await prisma.imageJob.updateMany({
    where: {
      id: job.id,
      status: JobStatus.PENDING,
    },
    data: {
      status: JobStatus.RUNNING,
      attempts: { increment: 1 },
      error: null,
      processedAt: null,
    },
  });

  if (claim.count === 0) {
    return {
      jobId: job.id,
      photoId: job.memoryMedia.id,
      status: "SKIPPED",
    };
  }

  try {
    await processImage(job.memoryMedia.originalKey, job.memoryMedia.id);
    return {
      jobId: job.id,
      photoId: job.memoryMedia.id,
      status: "DONE",
    };
  } catch (error) {
    return {
      jobId: job.id,
      photoId: job.memoryMedia.id,
      status: "FAILED",
      error: photoErrorMessage(error, "photo_processing_failed"),
    };
  }
}

export async function processPendingPhotoJobs(
  limit = PHOTO_PROCESS_BATCH_SIZE,
): Promise<ProcessPhotoJobResult[]> {
  const jobs = await prisma.imageJob.findMany({
    where: { status: JobStatus.PENDING },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: { memoryMediaId: true },
  });

  const results: ProcessPhotoJobResult[] = [];
  for (const job of jobs) {
    results.push(await processPhotoJobByMediaId(job.memoryMediaId));
  }
  return results;
}

export function triggerDevPhotoProcessing(photoId: string) {
  if (process.env.NODE_ENV === "production") return;

  setTimeout(() => {
    void processPhotoJobByMediaId(photoId).catch(error => {
      console.error("[photo-processing:dev]", error);
    });
  }, 0);
}
