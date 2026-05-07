import { JobStatus, PhotoStatus } from "@prisma/client";

import { MAX_PHOTO_UPLOAD_BYTES, photoErrorMessage } from "@/lib/photos";
import { prisma } from "@/lib/prisma";
import {
  buildPublicR2Url,
  deleteObject,
  getObjectBuffer,
  uploadObject,
} from "@/lib/r2";

const PUBLIC_CACHE_CONTROL = "public, max-age=31536000, immutable";
const MAX_SHARP_INPUT_PIXELS = 24_000_000;

const VARIANTS = [
  { name: "thumb", field: "thumbUrl", width: 200, quality: 80 },
  { name: "small", field: "smallUrl", width: 600, quality: 82 },
  { name: "medium", field: "mediumUrl", width: 1200, quality: 85 },
] as const;

type VariantField = (typeof VARIANTS)[number]["field"];

type ProcessedPhotoResult = {
  thumbUrl: string;
  smallUrl: string;
  mediumUrl: string;
};

export async function processImage(
  originalKey: string,
  photoId: string,
): Promise<ProcessedPhotoResult> {
  const existing = await prisma.memoryMedia.findUnique({
    where: { id: photoId },
    select: {
      id: true,
      originalKey: true,
      status: true,
      thumbUrl: true,
      smallUrl: true,
      mediumUrl: true,
      sizeBytes: true,
      mimeType: true,
    },
  });

  if (!existing) {
    throw new Error("photo_not_found");
  }

  if (
    existing.status === PhotoStatus.READY &&
    existing.thumbUrl &&
    existing.smallUrl &&
    existing.mediumUrl
  ) {
    await prisma.imageJob.updateMany({
      where: { memoryMediaId: photoId },
      data: {
        status: JobStatus.DONE,
        error: null,
        processedAt: new Date(),
      },
    });

    return {
      thumbUrl: existing.thumbUrl,
      smallUrl: existing.smallUrl,
      mediumUrl: existing.mediumUrl,
    };
  }

  const sourceKey = existing.originalKey || originalKey;
  const { buffer, contentType, sizeBytes } = await getObjectBuffer(sourceKey);
  if (buffer.length > MAX_PHOTO_UPLOAD_BYTES) {
    throw new Error("invalid_size_bytes");
  }

  const sharp = (await import("sharp")).default;
  const sharpOptions = { limitInputPixels: MAX_SHARP_INPUT_PIXELS };
  const metadata = await sharp(buffer, sharpOptions).rotate().metadata();
  const uploadedKeys: string[] = [];

  try {
    const variantUrls = {} as Record<VariantField, string>;

    for (const variant of VARIANTS) {
      const output = await sharp(buffer, sharpOptions)
        .rotate()
        .resize({
          width: variant.width,
          withoutEnlargement: true,
        })
        .webp({ quality: variant.quality })
        .toBuffer();

      const key = `photos/${photoId}/${variant.name}.webp`;
      await uploadObject({
        key,
        body: output,
        contentType: "image/webp",
        cacheControl: PUBLIC_CACHE_CONTROL,
      });
      uploadedKeys.push(key);
      variantUrls[variant.field] = buildPublicR2Url(key);
    }

    const result = {
      thumbUrl: variantUrls.thumbUrl,
      smallUrl: variantUrls.smallUrl,
      mediumUrl: variantUrls.mediumUrl,
    } satisfies ProcessedPhotoResult;

    await prisma.$transaction([
      prisma.memoryMedia.update({
        where: { id: photoId },
        data: {
          status: PhotoStatus.READY,
          url: result.mediumUrl,
          thumbUrl: result.thumbUrl,
          smallUrl: result.smallUrl,
          mediumUrl: result.mediumUrl,
          width: metadata.width ?? null,
          height: metadata.height ?? null,
          sizeBytes: sizeBytes ?? existing.sizeBytes ?? buffer.length,
          mimeType: contentType ?? existing.mimeType ?? null,
          error: null,
        },
      }),
      prisma.imageJob.updateMany({
        where: { memoryMediaId: photoId },
        data: {
          status: JobStatus.DONE,
          error: null,
          processedAt: new Date(),
        },
      }),
    ]);

    return result;
  } catch (error) {
    const message = photoErrorMessage(error, "photo_processing_failed");

    await Promise.all(
      uploadedKeys.map(key =>
        deleteObject(key).catch(() => {
          return undefined;
        }),
      ),
    );

    await prisma.$transaction([
      prisma.memoryMedia.update({
        where: { id: photoId },
        data: {
          status: PhotoStatus.ERROR,
          error: message,
        },
      }),
      prisma.imageJob.updateMany({
        where: { memoryMediaId: photoId },
        data: {
          status: JobStatus.FAILED,
          error: message,
          processedAt: new Date(),
        },
      }),
    ]);

    throw error;
  }
}
