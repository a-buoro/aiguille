export const MAX_PHOTO_UPLOAD_BYTES = 15_000_000;
export const PRESIGNED_UPLOAD_EXPIRES_SECONDS = 60 * 5;
export const PHOTO_PROCESS_BATCH_SIZE = 5;
export const PHOTO_POLL_INTERVAL_MS = 2_000;
export const PHOTO_SLOT_LIMIT = 4;
export const CLIENT_COMPRESS_MAX_SIZE_MB = 2;
export const CLIENT_COMPRESS_MAX_WIDTH_OR_HEIGHT = 2400;

export const ALLOWED_PHOTO_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
] as const;

export type AllowedPhotoContentType = (typeof ALLOWED_PHOTO_CONTENT_TYPES)[number];
export type PhotoUploadStatus =
  | "idle"
  | "compressing"
  | "uploading"
  | "processing"
  | "ready"
  | "error";

const CONTENT_TYPE_EXTENSION_MAP: Record<AllowedPhotoContentType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
};

export function isAllowedPhotoContentType(value: string): value is AllowedPhotoContentType {
  return ALLOWED_PHOTO_CONTENT_TYPES.includes(value as AllowedPhotoContentType);
}

export function extensionForPhotoContentType(contentType: AllowedPhotoContentType): string {
  return CONTENT_TYPE_EXTENSION_MAP[contentType];
}

export function safeUploadExtension(
  filename: string,
  contentType: AllowedPhotoContentType,
): string {
  const candidate = filename
    .trim()
    .toLowerCase()
    .split(".")
    .pop()
    ?.replace(/[^a-z0-9]/g, "");

  if (candidate && candidate.length <= 8) {
    if (candidate === "jpeg") return "jpg";
    if (candidate === "heif") return "heic";
    return candidate;
  }

  return extensionForPhotoContentType(contentType);
}

export function photoErrorMessage(error: unknown, fallback = "unexpected_error"): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }
  return fallback;
}
