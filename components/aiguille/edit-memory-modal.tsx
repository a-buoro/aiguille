"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

import type { MemoriesLang } from "@/lib/memories/lang";

import { PhotoUploadGrid } from "./photo-upload-grid";

type ExistingMedia = {
  id: string;
  src: string;
};

export function EditMemoryModal({
  open,
  lang,
  memoryId,
  initialDescription,
  initialMedia,
  onClose,
}: {
  open: boolean;
  lang: MemoriesLang;
  memoryId: string;
  initialDescription: string;
  initialMedia: ExistingMedia[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [description, setDescription] = useState(initialDescription);
  const [existingMedia, setExistingMedia] = useState(initialMedia);
  const [photoGridState, setPhotoGridState] = useState({
    readyPhotoIds: [] as string[],
    hasBusy: false,
    hasErrored: false,
  });
  const [photoGridResetKey, setPhotoGridResetKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const maxPhotos = 4;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    setDescription(initialDescription);
    setExistingMedia(initialMedia);
    setPhotoGridResetKey(value => value + 1);
    setError(null);
    setSubmitting(false);
  }, [initialDescription, initialMedia, open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open || !mounted) return null;

  const t = {
    title: lang === "fr" ? "Modifier le souvenir" : "Edit memory",
    intro:
      lang === "fr"
        ? "Ajuste la description et les photos de ton post."
        : "Update your post description and photos.",
    description: lang === "fr" ? "Description" : "Description",
    photos: lang === "fr" ? "Photos" : "Photos",
    close: lang === "fr" ? "Fermer" : "Close",
    cancel: lang === "fr" ? "Annuler" : "Cancel",
    save: lang === "fr" ? "Enregistrer" : "Save changes",
    saving: lang === "fr" ? "Enregistrement..." : "Saving...",
    remove: lang === "fr" ? "Retirer" : "Remove",
    maxPhotosReached:
      lang === "fr"
        ? "Tu as déjà ajouté les 4 photos maximum."
        : "You already have the maximum 4 photos.",
    errorBusy:
      lang === "fr"
        ? "Attends que les nouvelles photos aient fini leur traitement."
        : "Wait for the new photos to finish processing.",
    errorRetry:
      lang === "fr"
        ? "Corrige ou supprime les photos en erreur avant d'enregistrer."
        : "Fix or remove failed photos before saving.",
    errorGeneric:
      lang === "fr"
        ? "Impossible de mettre à jour le souvenir."
        : "Could not update the memory.",
  };

  const remainingUploadSlots = Math.max(0, maxPhotos - existingMedia.length);

  const handleSubmit = async () => {
    setError(null);

    if (photoGridState.hasBusy) {
      setError(t.errorBusy);
      return;
    }
    if (photoGridState.hasErrored) {
      setError(t.errorRetry);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/memories/${memoryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          photoIds: [...existingMedia.map(media => media.id), ...photoGridState.readyPhotoIds],
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? t.errorGeneric);
        return;
      }

      onClose();
      router.refresh();
    } catch {
      setError(t.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex min-h-0 items-center justify-center overflow-y-auto overscroll-y-contain bg-[color:rgba(12,20,14,0.42)] p-4 backdrop-blur-xl"
      role="presentation"
    >
      <div
        className="fixed inset-0 z-0 bg-[color:rgba(12,20,14,0.42)]"
        aria-hidden
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-memory-title"
        className="relative z-10 my-auto flex max-h-[min(100dvh-2rem,56rem)] w-full max-w-4xl flex-col overflow-hidden rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(34,52,41,0.985)_0%,rgba(18,28,22,0.992)_100%)] text-white shadow-[0_32px_90px_-30px_rgba(0,0,0,0.72)]"
        onClick={event => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4 md:px-6">
          <div>
            <h2 id="edit-memory-title" className="text-lg font-semibold text-white/92">
              {t.title}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-white/58">{t.intro}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/78 transition-colors hover:border-white/14 hover:bg-white/[0.05] hover:text-white"
            aria-label={t.close}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1.2fr)_minmax(16rem,0.9fr)] md:p-6">
          <div className="space-y-3">
            <label className="block space-y-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
                {t.description}
              </span>
              <textarea
                rows={8}
                value={description}
                onChange={event => setDescription(event.target.value)}
                className="w-full rounded-[26px] border border-white/15 bg-white/[0.06] px-4 py-3 text-sm leading-relaxed text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-white/25"
              />
            </label>
            {error ? <p className="text-sm text-red-200/90">{error}</p> : null}
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
                {t.photos}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {existingMedia.map(media => (
                  <div
                    key={media.id}
                    className="group relative aspect-square overflow-hidden rounded-2xl border border-white/15 bg-white/5 shadow-inner"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={media.src}
                      alt=""
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setExistingMedia(current => current.filter(item => item.id !== media.id))
                      }
                      className="absolute right-2 top-2 rounded-full border border-white/12 bg-black/55 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-white transition-colors hover:border-white/18 hover:bg-black/70"
                    >
                      {t.remove}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {remainingUploadSlots > 0 ? (
              <PhotoUploadGrid
                lang={lang}
                maxPhotos={remainingUploadSlots}
                resetKey={photoGridResetKey}
                onStateChange={setPhotoGridState}
              />
            ) : (
              <p className="text-[11px] leading-relaxed text-white/45">{t.maxPhotosReached}</p>
            )}
          </div>
        </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-white/10 px-5 py-4 md:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-white/78 transition-colors hover:border-white/14 hover:bg-white/[0.05] hover:text-white"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting}
            className="rounded-2xl bg-white px-5 py-2.5 text-sm font-semibold text-[#1b3022] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t.saving : t.save}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
