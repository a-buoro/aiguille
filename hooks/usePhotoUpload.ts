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
  invalid_content_type: "This file format is not supported for uploads.",
  invalid_size_bytes: "This photo is too large. Use a file under 15 MB.",
  could_not_presign_upload: "Could not upload the photo. Please retry.",
  invalid_presign_response: "The upload service returned an invalid response.",
  could_not_check_photo_status: "Could not confirm that the photo is ready yet.",
  photo_processing_failed: "The photo could not be processed. Please retry.",
  could_not_upload: "Could not upload the photo. Please retry.",
};

function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/** POST file to our server API with XHR so we get upload progress events. */
async function postFileWithProgress(
  file: File,
  onProgress: (pct: number) => void,
): Promise<{ photoId: string }> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/photos/upload", true);

    xhr.upload.onprogress = event => {
      if (!event.lengthComputable || event.total <= 0) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as { photoId?: string; error?: string };
          if (data.photoId) {
            resolve({ photoId: data.photoId });
          } else {
            reject(new Error(data.error ?? "could_not_upload"));
          }
        } catch {
          reject(new Error("could_not_upload"));
        }
        return;
      }
      try {
        const data = JSON.parse(xhr.responseText) as { error?: string };
        reject(new Error(data.error ?? "could_not_upload"));
      } catch {
        reject(new Error("could_not_upload"));
      }
    };

    xhr.onerror = () => reject(new Error("could_not_upload"));
    xhr.onabort = () => reject(new Error("could_not_upload"));
    xhr.send(body);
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

      // Upload via our server API (avoids browser→R2 CORS issues).
      // XHR gives us real upload progress events.
      const { photoId } = await postFileWithProgress(candidate, pct => {
        if (requestIdRef.current !== requestId) return;
        setState(prev => ({ ...prev, status: "uploading", progress: pct, error: null }));
      });

      if (requestIdRef.current !== requestId) return;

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
