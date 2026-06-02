import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import {
  MAX_PHOTO_UPLOAD_BYTES,
  PRESIGNED_UPLOAD_EXPIRES_SECONDS,
  isAllowedPhotoContentType,
} from "@/lib/photos";

type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicUrl: string;
};

let cachedClient: S3Client | null = null;
let cachedEndpoint = "";

function requiredEnv(name: keyof NodeJS.ProcessEnv): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${String(name).toLowerCase()}_not_configured`);
  }
  return value;
}

function getR2Config(): R2Config {
  return {
    accountId: requiredEnv("R2_ACCOUNT_ID"),
    accessKeyId: requiredEnv("R2_ACCESS_KEY_ID"),
    secretAccessKey: requiredEnv("R2_SECRET_ACCESS_KEY"),
    bucketName: requiredEnv("R2_BUCKET_NAME"),
    publicUrl: requiredEnv("R2_PUBLIC_URL").replace(/\/+$/, ""),
  };
}

function getClientAndConfig() {
  const config = getR2Config();
  const endpoint = `https://${config.accountId}.r2.cloudflarestorage.com`;

  if (!cachedClient || cachedEndpoint !== endpoint) {
    cachedClient = new S3Client({
      region: "auto",
      endpoint,
      forcePathStyle: true,
      // Recent AWS SDK versions add CRC32 checksum headers to presigned URLs by
      // default. Cloudflare R2 rejects browser PUTs that omit them, so only add
      // checksums when an operation strictly requires it.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
    cachedEndpoint = endpoint;
  }

  return { client: cachedClient, config };
}

function normalizeContentType(value: string | null | undefined): string {
  return value?.split(";")[0]?.trim().toLowerCase() ?? "";
}

export function assertValidPhotoObjectMetadata(metadata: {
  contentType: string | null;
  sizeBytes: number | null;
}): void {
  const contentType = normalizeContentType(metadata.contentType);
  if (!isAllowedPhotoContentType(contentType)) {
    throw new Error("invalid_content_type");
  }

  if (
    typeof metadata.sizeBytes !== "number" ||
    !Number.isFinite(metadata.sizeBytes) ||
    metadata.sizeBytes <= 0 ||
    metadata.sizeBytes > MAX_PHOTO_UPLOAD_BYTES
  ) {
    throw new Error("invalid_size_bytes");
  }
}

export function buildPublicR2Url(key: string): string {
  const { config } = getClientAndConfig();
  const normalizedKey = key.replace(/^\/+/, "");
  return `${config.publicUrl}/${normalizedKey}`;
}

export async function getPresignedUploadUrl(
  key: string,
  contentType: string,
  maxBytes = MAX_PHOTO_UPLOAD_BYTES,
): Promise<string> {
  if (!Number.isFinite(maxBytes) || maxBytes <= 0 || maxBytes > MAX_PHOTO_UPLOAD_BYTES) {
    throw new Error("invalid_upload_limit");
  }

  const { client, config } = getClientAndConfig();
  const command = new PutObjectCommand({
    Bucket: config.bucketName,
    Key: key,
    ContentType: contentType,
  });

  return getSignedUrl(client, command, {
    expiresIn: PRESIGNED_UPLOAD_EXPIRES_SECONDS,
  });
}

export async function uploadObject(args: {
  key: string;
  body: Buffer | Uint8Array | string;
  contentType: string;
  cacheControl?: string;
}): Promise<void> {
  const { client, config } = getClientAndConfig();
  await client.send(
    new PutObjectCommand({
      Bucket: config.bucketName,
      Key: args.key,
      Body: args.body,
      ContentType: args.contentType,
      CacheControl: args.cacheControl,
    }),
  );
}

export async function getObjectBuffer(key: string): Promise<{
  buffer: Buffer;
  contentType: string | null;
  sizeBytes: number | null;
}> {
  const { client, config } = getClientAndConfig();
  const response = await client.send(
    new GetObjectCommand({
      Bucket: config.bucketName,
      Key: key,
    }),
  );

  if (!response.Body) {
    throw new Error("photo_body_missing");
  }

  const metadata = {
    contentType: response.ContentType ?? null,
    sizeBytes:
      typeof response.ContentLength === "number" ? response.ContentLength : null,
  };
  assertValidPhotoObjectMetadata(metadata);

  const bytes = await response.Body.transformToByteArray();
  return {
    buffer: Buffer.from(bytes),
    contentType: normalizeContentType(metadata.contentType),
    sizeBytes: metadata.sizeBytes,
  };
}

export async function headObject(key: string): Promise<{
  contentType: string | null;
  sizeBytes: number | null;
}> {
  const { client, config } = getClientAndConfig();
  const response = await client.send(
    new HeadObjectCommand({
      Bucket: config.bucketName,
      Key: key,
    }),
  );

  return {
    contentType: response.ContentType ?? null,
    sizeBytes:
      typeof response.ContentLength === "number" ? response.ContentLength : null,
  };
}

export async function deleteObject(key: string): Promise<void> {
  const { client, config } = getClientAndConfig();
  await client.send(
    new DeleteObjectCommand({
      Bucket: config.bucketName,
      Key: key,
    }),
  );
}

/**
 * Best-effort deletion of every R2 object backing a photo: the original
 * upload plus the generated thumb/small/medium variants. Never throws so
 * that DB deletion is not blocked by storage hiccups; failures are logged.
 */
export async function deletePhotoObjects(args: {
  photoId: string;
  originalKey?: string | null;
}): Promise<void> {
  const keys = new Set<string>();
  if (args.originalKey) keys.add(args.originalKey);
  for (const variant of ["thumb", "small", "medium"]) {
    keys.add(`photos/${args.photoId}/${variant}.webp`);
  }

  await Promise.all(
    [...keys].map(async key => {
      try {
        await deleteObject(key);
      } catch (error) {
        console.error(`Failed to delete R2 object ${key}`, error);
      }
    }),
  );
}
