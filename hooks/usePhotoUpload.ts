"use client";

import imageCompression from "browser-image-compression";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  CLIENT_COMPRESS_MAX_SIZE_MB,
  CLIENT_COMPRESS_MAX_WIDTH_OR_HEIGHT,
  PHOTO_POLL_INTERVAL_MS,
  type PhotoUploadStatus,
} from "@/lib/photos";

type ReadyUrls = {
  thumbUrl: string | null;
  smallUrl: string | null;
  mediumUrl: string | null;
};

export type PhotoUploadState = ReadyUrls & {
  status: PhotoUploadStatus;
  progress: number;
  photoId: string | null;
  error: string | null;
  previewUrl: string | null;
};

const INITIAL_STATE: PhotoUploadState = {
  status: "idle",
  progress: 0,
  photoId: null,
  error: null,
  previewUrl: null,
  thumbUrl: null,
  smallUrl: null,
  mediumUrl: null,
};

const FRIENDLY_ERROR_MESSAGES: Record<string, string> = {
  upload_network_error: "Could not reach the photo storage service. Please retry.",
  upload_aborted: "The photo upload was interrupted. Please retry.",
  invalid_content_type: "This file format is not supported for uploads.",
  invalid_size_bytes: "This photo is too large. Use a file under 15 MB.",
  could_not_presign_upload: "Could not prepare the upload. Please retry.",
  invalid_presign_response: "The upload service returned an invalid response.",
  could_not_confirm_upload: "The upload finished, but confirmation failed. Please retry.",
  could_not_check_photo_status: "Could not confirm that the photo is ready yet.",
  photo_processing_failed: "The photo could not be processed. Please retry.",
};

function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function uploadWithProgress(args: {
  uploadUrl: string;
  file: File;
  onProgress: (progress: number) => void;
}): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", args.uploadUrl, true);
    xhr.setRequestHeader("Content-Type", args.file.type);

    xhr.upload.onprogress = event => {
      if (!event.lengthComputable || event.total <= 0) return;
      const progress = Math.round((event.loaded / event.total) * 100);
      args.onProgress(progress);
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      reject(new Error(`upload_failed_${xhr.status}`));
    };

    xhr.onerror = () => reject(new Error("upload_network_error"));
    xhr.onabort = () => reject(new Error("upload_aborted"));
    xhr.send(args.file);
  });
}

function errorMessageFrom(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim()) {
    return FRIENDLY_ERROR_MESSAGES[value] ?? value.trim();
  }
  if (value instanceof Error && value.message.trim()) {
    const message = value.message.trim();
    if (FRIENDLY_ERROR_MESSAGES[message]) {
      return FRIENDLY_ERROR_MESSAGES[message];
    }
    if (message.startsWith("upload_failed_")) {
      const status = message.split("_").pop() ?? "?";
      return `The upload was rejected by storage (${status}). Please retry.`;
    }
    return message;
  }
  return fallback;
}

export function usePhotoUpload() {
  const [state, setState] = useState<PhotoUploadState>(INITIAL_STATE);
  const currentPreviewUrl = useRef<string | null>(null);
  const lastFileRef = useRef<File | null>(null);
  const requestIdRef = useRef(0);

  const revokePreview = useCallback(() => {
    if (currentPreviewUrl.current) {
      URL.revokeObjectURL(currentPreviewUrl.current);
      currentPreviewUrl.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    requestIdRef.current += 1;
    revokePreview();
    setState(INITIAL_STATE);
  }, [revokePreview]);

  useEffect(() => {
    return () => revokePreview();
  }, [revokePreview]);

  const upload = useCallback(async (file: File) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    lastFileRef.current = file;

    revokePreview();
    const previewUrl = URL.createObjectURL(file);
    currentPreviewUrl.current = previewUrl;
    setState({
      ...INITIAL_STATE,
      status: "compressing",
      previewUrl,
    });

    try {
      let candidate = file;

      try {
        const compressed = await imageCompression(file, {
          maxSizeMB: CLIENT_COMPRESS_MAX_SIZE_MB,
          maxWidthOrHeight: CLIENT_COMPRESS_MAX_WIDTH_OR_HEIGHT,
          useWebWorker: true,
        });

        if (requestIdRef.current !== requestId) return;

        candidate = new File([compressed], file.name, {
          type: compressed.type || file.type,
          lastModified: file.lastModified,
        });
      } catch {
        candidate = file;
      }

      if (requestIdRef.current !== requestId) return;

      setState(prev => ({
        ...prev,
        status: "uploading",
        progress: 0,
        error: null,
      }));

      const presignRes = await fetch("/api/photos/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: candidate.name,
          contentType: candidate.type,
          sizeBytes: candidate.size,
        }),
      });
      const presignData = (await presignRes.json().catch(() => ({}))) as {
        uploadUrl?: unknown;
        photoId?: unknown;
        error?: unknown;
      };

      if (!presignRes.ok) {
        throw new Error(errorMessageFrom(presignData.error, "could_not_presign_upload"));
      }

      const uploadUrl =
        typeof presignData.uploadUrl === "string" ? presignData.uploadUrl : "";
      const photoId = typeof presignData.photoId === "string" ? presignData.photoId : "";
      if (!uploadUrl || !photoId) {
        throw new Error("invalid_presign_response");
      }

      if (requestIdRef.current !== requestId) return;

      await uploadWithProgress({
        uploadUrl,
        file: candidate,
        onProgress: progress => {
          if (requestIdRef.current !== requestId) return;
          setState(prev => ({
            ...prev,
            status: "uploading",
            progress,
            photoId,
            error: null,
          }));
        },
      });

      if (requestIdRef.current !== requestId) return;

      const confirmRes = await fetch("/api/photos/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId }),
      });
      const confirmData = (await confirmRes.json().catch(() => ({}))) as {
        error?: unknown;
      };
      if (!confirmRes.ok) {
        throw new Error(errorMessageFrom(confirmData.error, "could_not_confirm_upload"));
      }

      setState(prev => ({
        ...prev,
        status: "processing",
        progress: 100,
        photoId,
        error: null,
      }));

      while (requestIdRef.current === requestId) {
        await wait(PHOTO_POLL_INTERVAL_MS);

        const statusRes = await fetch(`/api/photos/${photoId}/status`, {
          method: "GET",
          cache: "no-store",
        });
        const statusData = (await statusRes.json().catch(() => ({}))) as {
          status?: unknown;
          thumbUrl?: unknown;
          smallUrl?: unknown;
          mediumUrl?: unknown;
          error?: unknown;
        };

        if (!statusRes.ok) {
          throw new Error(errorMessageFrom(statusData.error, "could_not_check_photo_status"));
        }

        if (statusData.status === "READY") {
          setState(prev => ({
            ...prev,
            status: "ready",
            progress: 100,
            photoId,
            thumbUrl:
              typeof statusData.thumbUrl === "string" ? statusData.thumbUrl : null,
            smallUrl:
              typeof statusData.smallUrl === "string" ? statusData.smallUrl : null,
            mediumUrl:
              typeof statusData.mediumUrl === "string" ? statusData.mediumUrl : null,
            error: null,
          }));
          return;
        }

        if (statusData.status === "ERROR") {
          throw new Error(errorMessageFrom(statusData.error, "photo_processing_failed"));
        }
      }
    } catch (error) {
      if (requestIdRef.current !== requestId) return;
      setState(prev => ({
        ...prev,
        status: "error",
        progress: 0,
        error: errorMessageFrom(error, "photo_upload_failed"),
      }));
    }
  }, [revokePreview]);

  const retry = useCallback(async () => {
    if (!lastFileRef.current) return;
    await upload(lastFileRef.current);
  }, [upload]);

  return {
    state,
    upload,
    retry,
    reset,
  };
}
