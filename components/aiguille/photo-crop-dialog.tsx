"use client";

import { X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { createPortal } from "react-dom";

const CROP_ASPECT = 4 / 5;

async function createImage(src: string) {
  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image_load_failed"));
    image.src = src;
  });
}

async function cropImageFile(file: File, area: Area) {
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = await createImage(sourceUrl);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas_context_unavailable");

    const width = Math.max(1, Math.round(area.width));
    const height = Math.max(1, Math.round(area.height));
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        result => {
          if (result) resolve(result);
          else reject(new Error("crop_blob_failed"));
        },
        file.type || "image/jpeg",
        0.95,
      );
    });
    return new File([blob], file.name, { type: blob.type || file.type, lastModified: file.lastModified });
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

/** Render the cropped portion of an image inside a box using percentage-based Area. */
function CropPreview({ src, croppedArea }: { src: string; croppedArea: Area | null }) {
  if (!croppedArea) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" className="h-full w-full object-cover" />
    );
  }

  const scaleW = 100 / croppedArea.width;
  const scaleH = 100 / croppedArea.height;
  const translateX = -(croppedArea.x / croppedArea.width) * 100;
  const translateY = -(croppedArea.y / croppedArea.height) * 100;

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        style={{
          position: "absolute",
          width: `${scaleW * 100}%`,
          height: `${scaleH * 100}%`,
          left: `${translateX}%`,
          top: `${translateY}%`,
        }}
      />
    </div>
  );
}

export function PhotoCropDialog({
  file,
  lang,
  onCancel,
  onUseOriginal,
  onConfirm,
}: {
  file: File | null;
  lang: "en" | "fr";
  onCancel: () => void;
  onUseOriginal: (file: File) => void;
  onConfirm: (file: File) => void;
}) {
  const [isMounted, setIsMounted] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { setIsMounted(true); }, []);

  useEffect(() => {
    if (!file) return;
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedArea(null);
    setCroppedAreaPixels(null);
    setSubmitting(false);
  }, [file]);

  useEffect(() => {
    if (!file) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [file]);

  const previewUrl = useMemo(() => {
    if (!file) return null;
    return URL.createObjectURL(file);
  }, [file]);

  useEffect(() => {
    return () => { if (previewUrl) URL.revokeObjectURL(previewUrl); };
  }, [previewUrl]);

  if (!file || !previewUrl || !isMounted) return null;

  const t = {
    title: lang === "fr" ? "Recadrer la photo" : "Crop photo",
    subtitle:
      lang === "fr"
        ? "Ajuste le cadrage — l'aperçu à droite reflète exactement le résultat."
        : "Adjust the crop — the preview on the right reflects the exact result.",
    preview: lang === "fr" ? "Aperçu carte" : "Card preview",
    zoom: lang === "fr" ? "Zoom" : "Zoom",
    cancel: lang === "fr" ? "Annuler" : "Cancel",
    useOriginal: lang === "fr" ? "Utiliser l'original" : "Use original",
    apply: lang === "fr" ? "Appliquer" : "Apply crop",
    close: lang === "fr" ? "Fermer le recadrage" : "Close crop dialog",
  };

  const handleConfirm = async () => {
    if (!croppedAreaPixels) { onUseOriginal(file); return; }
    setSubmitting(true);
    try {
      const cropped = await cropImageFile(file, croppedAreaPixels);
      onConfirm(cropped);
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[210] flex min-h-0 items-center justify-center overflow-y-auto overscroll-y-contain bg-[color:rgba(12,20,14,0.42)] p-4 backdrop-blur-xl"
      role="presentation"
    >
      <div className="fixed inset-0 z-0 bg-[color:rgba(12,20,14,0.42)]" aria-hidden onClick={onCancel} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-crop-title"
        className="relative z-10 my-auto w-full max-w-5xl overflow-hidden rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(34,52,41,0.985)_0%,rgba(18,28,22,0.992)_100%)] text-white shadow-[0_32px_90px_-30px_rgba(0,0,0,0.72)]"
        onClick={event => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 md:px-6">
          <div>
            <h2 id="photo-crop-title" className="text-lg font-semibold text-white/92">{t.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-white/58">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/78 transition-colors hover:border-white/14 hover:bg-white/[0.05] hover:text-white"
            aria-label={t.close}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1.35fr)_minmax(16rem,0.8fr)] md:p-6">
          {/* Left: interactive cropper */}
          <div className="space-y-4">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[26px] border border-white/10 bg-black/25">
              <Cropper
                image={previewUrl}
                crop={crop}
                zoom={zoom}
                aspect={CROP_ASPECT}
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(area, areaPixels) => {
                  setCroppedArea(area);
                  setCroppedAreaPixels(areaPixels);
                }}
              />
            </div>
            <label className="block space-y-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
                {t.zoom}
              </span>
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={zoom}
                onChange={event => setZoom(Number(event.target.value))}
                className="w-full accent-white"
              />
            </label>
          </div>

          {/* Right: live preview matching exact crop */}
          <div className="space-y-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
              {t.preview}
            </p>
            <div className="overflow-hidden rounded-[26px] border border-white/10 bg-black/25 p-3">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-[#122018]">
                <CropPreview src={previewUrl} croppedArea={croppedArea} />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 px-5 py-4 md:px-6">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-white/78 transition-colors hover:border-white/14 hover:bg-white/[0.05] hover:text-white"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={() => onUseOriginal(file)}
            className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-white/78 transition-colors hover:border-white/14 hover:bg-white/[0.05] hover:text-white"
          >
            {t.useOriginal}
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={submitting}
            className="rounded-2xl bg-white px-5 py-2.5 text-sm font-semibold text-[#1b3022] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t.apply}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
