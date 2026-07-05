"use client";

import { X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { usePhotoUpload } from "@/hooks/usePhotoUpload";
import type { MemoriesLang } from "@/lib/memories/lang";

import { PhotoCropDialog } from "./photo-crop-dialog";

type PhotoUploadGridState = {
  readyPhotoIds: string[];
  hasBusy: boolean;
  hasErrored: boolean;
};

type CropQueueItem = {
  slotIndex: number;
  file: File;
};

function isBusy(status: string) {
  return status === "compressing" || status === "uploading" || status === "processing";
}

export function PhotoUploadGrid({
  lang,
  maxPhotos = 4,
  resetKey = 0,
  onStateChange,
}: {
  lang: MemoriesLang;
  maxPhotos?: number;
  resetKey?: number;
  onStateChange?: (state: PhotoUploadGridState) => void;
}) {
  const fileInputs = useRef<(HTMLInputElement | null)[]>([]);
  const upload0 = usePhotoUpload();
  const upload1 = usePhotoUpload();
  const upload2 = usePhotoUpload();
  const upload3 = usePhotoUpload();
  const allUploads = [upload0, upload1, upload2, upload3] as const;

  const clampedMax = Math.max(0, Math.min(4, maxPhotos));
  // displayOrder[displayIndex] = uploadSlotIndex — reordering swaps these
  const [displayOrder, setDisplayOrder] = useState<number[]>([0, 1, 2, 3]);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  const visibleUploads = displayOrder
    .slice(0, clampedMax)
    .map(slotIdx => allUploads[slotIdx]!);

  const [cropQueue, setCropQueue] = useState<CropQueueItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const lastEmittedState = useRef<string | null>(null);

  const t = {
    help: lang === "fr" ? "Ajoute jusqu'à quatre aperçus." : "Add up to four previews.",
    multipleHint:
      lang === "fr"
        ? "Tu peux sélectionner plusieurs photos d'un coup."
        : "You can pick several photos at once.",
    dragHint: lang === "fr" ? "Glisse pour réordonner." : "Drag to reorder.",
    processing:
      lang === "fr"
        ? "Les photos sont encore en cours de traitement. Le partage se débloque une fois chaque photo prête."
        : "Photos are still processing. Share unlocks once every selected photo is ready.",
    failed:
      lang === "fr"
        ? "Une ou plusieurs photos ont échoué. Réessaie-les ou supprime-les avant de publier."
        : "One or more photos failed. Retry them or remove them before publishing.",
    add: lang === "fr" ? "Ajouter" : "Add",
    compressing: lang === "fr" ? "Compression" : "Compressing",
    uploading: lang === "fr" ? "Envoi" : "Uploading",
    processingLabel: lang === "fr" ? "Traitement" : "Processing",
    photoUploadFailed: lang === "fr" ? "L'envoi de la photo a échoué." : "Photo upload failed.",
    retry: lang === "fr" ? "Réessayer" : "Retry",
    ready: lang === "fr" ? "Prête" : "Ready",
    removePhoto: lang === "fr" ? "Supprimer la photo" : "Remove photo",
    limitReached:
      lang === "fr"
        ? "Seules quatre photos peuvent être préparées à la fois."
        : "Only four photos can be prepared at once.",
    invalidType:
      lang === "fr"
        ? "Sélectionne uniquement des fichiers image."
        : "Please select image files only.",
    noMoreSlots:
      lang === "fr"
        ? "Supprime une photo avant d'en ajouter une nouvelle."
        : "Remove a photo before adding a new one.",
  };

  const activeCrop = cropQueue[0] ?? null;

  const readyPhotoIds = useMemo(
    () =>
      visibleUploads.flatMap(upload =>
        upload.state.status === "ready" && upload.state.photoId ? [upload.state.photoId] : [],
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visibleUploads],
  );
  const hasBusy = visibleUploads.some(upload => isBusy(upload.state.status));
  const hasErrored = visibleUploads.some(upload => upload.state.status === "error");

  useEffect(() => {
    const signature = JSON.stringify({ readyPhotoIds, hasBusy, hasErrored });
    if (lastEmittedState.current === signature) return;
    lastEmittedState.current = signature;
    onStateChange?.({ readyPhotoIds, hasBusy, hasErrored });
  }, [hasBusy, hasErrored, onStateChange, readyPhotoIds]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    allUploads.forEach(upload => upload.reset());
    setCropQueue([]);
    setNotice(null);
    setDisplayOrder([0, 1, 2, 3]);
    lastEmittedState.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  const queueFiles = (displayIndex: number, fileList: FileList | null) => {
    const files = Array.from(fileList ?? []).filter(file => file.type.startsWith("image/"));
    if (!files.length) {
      if ((fileList?.length ?? 0) > 0) setNotice(t.invalidType);
      return;
    }

    setCropQueue(currentQueue => {
      const reserved = new Set(currentQueue.map(item => item.slotIndex));
      // find available upload slots (by slot index, not display index)
      const available = displayOrder
        .slice(0, clampedMax)
        .filter(slotIdx => allUploads[slotIdx]!.state.status === "idle" && !reserved.has(slotIdx));

      // prefer the slot at the clicked display position first
      const clickedSlot = displayOrder[displayIndex]!;
      const orderedAvailable = available.includes(clickedSlot)
        ? [clickedSlot, ...available.filter(s => s !== clickedSlot)]
        : available;

      if (orderedAvailable.length === 0) { setNotice(t.noMoreSlots); return currentQueue; }

      const accepted = files.slice(0, orderedAvailable.length);
      if (accepted.length < files.length) setNotice(t.limitReached);

      return [
        ...currentQueue,
        ...accepted.map((file, idx) => ({ slotIndex: orderedAvailable[idx]!, file })),
      ];
    });
  };

  const advanceQueue = () => setCropQueue(current => current.slice(1));

  const handleUpload = (slotIndex: number, file: File) => {
    void allUploads[slotIndex]?.upload(file);
    advanceQueue();
  };

  // Drag-and-drop reordering
  const handleDragStart = (displayIndex: number) => {
    setDragFrom(displayIndex);
  };

  const handleDragOver = (event: React.DragEvent, displayIndex: number) => {
    event.preventDefault();
    setDragOver(displayIndex);
  };

  const handleDrop = (displayIndex: number) => {
    if (dragFrom === null || dragFrom === displayIndex) {
      setDragFrom(null);
      setDragOver(null);
      return;
    }
    setDisplayOrder(prev => {
      const next = [...prev];
      [next[dragFrom], next[displayIndex]] = [next[displayIndex]!, next[dragFrom]!];
      return next;
    });
    setDragFrom(null);
    setDragOver(null);
  };

  const handleDragEnd = () => {
    setDragFrom(null);
    setDragOver(null);
  };

  const hasAnyPhoto = visibleUploads.some(u => u.state.status !== "idle");

  return (
    <>
      <div className="space-y-4">
        <p className="text-xs leading-relaxed text-white/50">{t.help}</p>
        <p className="text-[11px] leading-relaxed text-white/38">
          {t.multipleHint}
          {hasAnyPhoto ? <> · {t.dragHint}</> : null}
        </p>
        {notice ? <p className="text-[11px] leading-relaxed text-white/58">{notice}</p> : null}
        {hasBusy ? (
          <p className="text-[11px] leading-relaxed text-white/42">{t.processing}</p>
        ) : null}
        {hasErrored ? (
          <p className="text-[11px] leading-relaxed text-red-200/80">{t.failed}</p>
        ) : null}
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
          {visibleUploads.map((upload, displayIndex) => {
            const slotIndex = displayOrder[displayIndex]!;
            const slot = upload.state;
            const isUploadingState = slot.status === "compressing" || slot.status === "uploading";
            const isProcessingState = slot.status === "processing";
            const isReadyState = slot.status === "ready";
            const isOccupied = slot.status !== "idle";
            const isDraggingThis = dragFrom === displayIndex;
            const isDropTarget = dragOver === displayIndex && dragFrom !== null && dragFrom !== displayIndex;

            const displaySrc =
              slot.status === "ready"
                ? slot.mediumUrl ?? slot.smallUrl ?? slot.thumbUrl ?? slot.previewUrl
                : slot.previewUrl;
            const srcSet = [
              slot.smallUrl ? `${slot.smallUrl} 600w` : null,
              slot.mediumUrl ? `${slot.mediumUrl} 1200w` : null,
            ]
              .filter(Boolean)
              .join(", ");

            return (
              <div
                key={displayIndex}
                className={`group relative aspect-[4/3] overflow-hidden rounded-2xl border bg-white/5 shadow-inner min-[380px]:aspect-square transition-[border-color,opacity] duration-150 ${
                  isDropTarget
                    ? "border-white/40 ring-2 ring-white/20"
                    : "border-white/15"
                } ${isDraggingThis ? "opacity-50" : "opacity-100"}`}
                draggable={isOccupied}
                onDragStart={() => handleDragStart(displayIndex)}
                onDragOver={e => handleDragOver(e, displayIndex)}
                onDrop={() => handleDrop(displayIndex)}
                onDragEnd={handleDragEnd}
              >
                <input
                  ref={el => { fileInputs.current[displayIndex] = el; }}
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={event => {
                    queueFiles(displayIndex, event.target.files);
                    event.target.value = "";
                  }}
                />

                {slot.status === "idle" ? (
                  <button
                    type="button"
                    onClick={() => fileInputs.current[displayIndex]?.click()}
                    className="flex h-full w-full flex-col items-center justify-center gap-1 px-2 text-center font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-white/35 transition-colors hover:text-white/55"
                  >
                    <span className="text-lg font-light leading-none text-white/25">+</span>
                    {t.add}
                  </button>
                ) : (
                  <>
                    {displaySrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={displaySrc}
                        srcSet={srcSet || undefined}
                        sizes="(max-width: 380px) 100vw, (max-width: 768px) 50vw, 25vw"
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                        draggable={false}
                      />
                    ) : (
                      <div className="h-full w-full bg-white/[0.04]" />
                    )}

                    {/* Drag handle hint on hover */}
                    {isReadyState ? (
                      <div className="pointer-events-none absolute inset-0 flex cursor-grab items-center justify-center opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing">
                        <div className="rounded-full bg-black/50 px-2.5 py-1 backdrop-blur-sm">
                          <svg className="h-4 w-4 text-white/80" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                            <circle cx="7" cy="5" r="1.5" />
                            <circle cx="13" cy="5" r="1.5" />
                            <circle cx="7" cy="10" r="1.5" />
                            <circle cx="13" cy="10" r="1.5" />
                            <circle cx="7" cy="15" r="1.5" />
                            <circle cx="13" cy="15" r="1.5" />
                          </svg>
                        </div>
                      </div>
                    ) : null}

                    {isUploadingState ? (
                      <div className="absolute inset-0 flex flex-col items-end justify-end bg-gradient-to-t from-black/75 via-black/30 to-transparent p-3">
                        <div className="w-full space-y-1.5">
                          <div className="flex items-center justify-between">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
                              {slot.status === "compressing" ? t.compressing : t.uploading}
                            </p>
                            {slot.status === "uploading" && slot.progress > 0 ? (
                              <p className="text-[10px] tabular-nums text-white/60">{slot.progress}%</p>
                            ) : null}
                          </div>
                          <div className="h-1 overflow-hidden rounded-full bg-white/15">
                            <div
                              className="h-full rounded-full bg-white transition-[width] duration-150 ease-out"
                              style={{ width: `${slot.status === "compressing" ? 12 : slot.progress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {isProcessingState ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/40 backdrop-blur-[2px]">
                        <svg className="h-8 w-8 animate-spin text-white/70" viewBox="0 0 24 24" fill="none" aria-hidden>
                          <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" />
                          <path className="opacity-80" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" d="M12 2a10 10 0 0 1 10 10" />
                        </svg>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70">
                          {t.processingLabel}
                        </p>
                      </div>
                    ) : null}

                    {slot.status === "error" ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60 px-3 text-center backdrop-blur-sm">
                        <p className="text-[11px] leading-snug text-red-100/90">
                          {slot.error ?? t.photoUploadFailed}
                        </p>
                        <button
                          type="button"
                          onClick={() => void upload.retry()}
                          className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-white/18"
                        >
                          {t.retry}
                        </button>
                      </div>
                    ) : null}

                    {isReadyState ? (
                      <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-3 pb-2.5 pt-8 pointer-events-none">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden />
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-100/90">
                          {t.ready}
                        </p>
                      </div>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => upload.reset()}
                      className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/70 min-[380px]:h-7 min-[380px]:w-7"
                      aria-label={`${t.removePhoto} ${displayIndex + 1}`}
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <PhotoCropDialog
        file={activeCrop?.file ?? null}
        lang={lang}
        onCancel={advanceQueue}
        onUseOriginal={file => handleUpload(activeCrop?.slotIndex ?? 0, file)}
        onConfirm={file => handleUpload(activeCrop?.slotIndex ?? 0, file)}
      />
    </>
  );
}
