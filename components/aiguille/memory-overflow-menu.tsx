"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronRight,
  Link2,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

import { EditMemoryModal } from "./edit-memory-modal";

type Props = {
  memoryId: string;
  shareTitle: string;
  authorHandle: string;
  canEdit?: boolean;
  description?: string;
  media?: Array<{
    id: string;
    url: string | null;
    smallUrl: string | null;
    mediumUrl: string | null;
  }>;
  className?: string;
};

type StatusMessage = {
  kind: "copied";
  label: string;
};

const MENU_ITEM_CLASS =
  "flex w-full items-start gap-3 rounded-2xl px-3 py-2.5 text-left text-white/78 transition-colors hover:bg-white/[0.04] hover:text-white";

const REPORT_REASONS = [
  "I just don't like it",
  "Bullying or unwanted contact",
  "Suicide, self-injury or eating disorders",
  "Violence, hate or exploitation",
  "Selling or promoting restricted items",
  "Nudity or sexual activity",
  "Scam, fraud or spam",
  "False information",
  "Report as unlawful",
] as const;

async function copyText(value: string, promptLabel: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  window.prompt(promptLabel, value);
}

export function MemoryOverflowMenu({
  memoryId,
  shareTitle,
  authorHandle,
  canEdit = false,
  description = "",
  media = [],
  className,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [reportStep, setReportStep] = useState<"reasons" | "confirmation">(
    "reasons",
  );
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null);
  const reportReasons = useMemo(
    () =>
      lang === "fr"
        ? [
            "Je n’aime simplement pas ça",
            "Harcèlement ou contact non souhaité",
            "Suicide, automutilation ou troubles alimentaires",
            "Violence, haine ou exploitation",
            "Vente ou promotion de produits réglementés",
            "Nudité ou activité sexuelle",
            "Arnaque, fraude ou spam",
            "Fausse information",
            "Signaler comme illégal",
          ]
        : [...REPORT_REASONS],
    [lang],
  );
  const t = {
    promptCopy: lang === "fr" ? "Copie ce lien" : "Copy this link",
    linkCopied: lang === "fr" ? "Lien copié" : "Link copied",
    linkCopiedInstagram:
      lang === "fr" ? "Lien copié pour Instagram" : "Link copied for Instagram",
    linkCopiedMessenger:
      lang === "fr" ? "Lien copié pour Messenger" : "Link copied for Messenger",
    moreOptions: lang === "fr" ? "Plus d’options" : "More options",
    instagramHelp:
      lang === "fr"
        ? "Copie le lien, puis ouvre Instagram."
        : "Copy the link, then open Instagram.",
    whatsappHelp:
      lang === "fr"
        ? "Partage ce souvenir directement dans WhatsApp."
        : "Share this memory directly in WhatsApp.",
    messengerHelp:
      lang === "fr"
        ? "Copie le lien, puis ouvre Messenger."
        : "Copy the link, then open Messenger.",
    emailHelp:
      lang === "fr"
        ? "Prépare un email avec le lien du souvenir."
        : "Prepare an email with the memory link.",
    copyLink: lang === "fr" ? "Copier le lien" : "Copy link",
    copyLinkHelp:
      lang === "fr"
        ? "Copie le lien de ce post dans le presse-papiers."
        : "Copy this post link to the clipboard.",
    reportMemory: lang === "fr" ? "Signaler le souvenir" : "Report memory",
    reportMemoryHelp:
      lang === "fr"
        ? "Ouvre la fenêtre de signalement pour ce post."
        : "Open the reporting pop-up for this post.",
    editMemory: lang === "fr" ? "Modifier le post" : "Edit post",
    editMemoryHelp:
      lang === "fr"
        ? "Modifie la description et les photos de ce souvenir."
        : "Edit the description and photos for this memory.",
    deleteMemory: lang === "fr" ? "Supprimer le post" : "Delete post",
    deleteMemoryHelp:
      lang === "fr"
        ? "Supprime définitivement ce souvenir et ses photos."
        : "Permanently delete this memory and its photos.",
    deleteTitle:
      lang === "fr" ? "Supprimer ce souvenir ?" : "Delete this memory?",
    deleteBody:
      lang === "fr"
        ? "Cette action est définitive. Le souvenir, ses photos, likes et commentaires seront supprimés."
        : "This action is permanent. The memory, its photos, likes and comments will be removed.",
    deleteConfirm: lang === "fr" ? "Supprimer" : "Delete",
    deleting: lang === "fr" ? "Suppression..." : "Deleting...",
    deleteErrorLabel:
      lang === "fr"
        ? "Impossible de supprimer ce souvenir. Réessaie."
        : "Could not delete this memory. Please try again.",
    cancel: lang === "fr" ? "Annuler" : "Cancel",
    closeDialog:
      lang === "fr" ? "Fermer la fenêtre de signalement" : "Close report dialog",
    report: lang === "fr" ? "Signaler" : "Report",
    whyReport:
      lang === "fr"
        ? "Pourquoi signalez-vous ce post ?"
        : "Why are you reporting this post?",
    thanks: lang === "fr" ? "Merci pour votre retour" : "Thanks for your feedback",
    standards:
      lang === "fr"
        ? "Quand vous voyez quelque chose qui ne vous plaît pas sur L'Aiguille, vous pouvez le signaler si cela ne respecte pas nos Standards de la communauté."
        : "When you see something that you don't like on L'Aiguille, you can report it if it doesn't follow our Community Standards.",
    reason: lang === "fr" ? "Motif" : "Reason",
    continue:
      lang === "fr"
        ? `Vous pouvez continuer à personnaliser votre feed pour ${authorHandle}.`
        : `You can continue customizing your feed experience for ${authorHandle}.`,
    learnMore:
      lang === "fr"
        ? "En savoir plus sur nos Standards de la communauté"
        : "Learn more about our Community Standards",
    close: lang === "fr" ? "Fermer" : "Close",
  };

  const shareUrl = useMemo(
    () => (typeof window === "undefined" ? "" : window.location.href),
    [],
  );
  const shareText = `${shareTitle}\n${shareUrl}`.trim();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (!reportOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setReportOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [reportOpen]);

  useEffect(() => {
    if (!statusMessage) return;
    const timeout = window.setTimeout(() => setStatusMessage(null), 2200);
    return () => window.clearTimeout(timeout);
  }, [statusMessage]);

  useEffect(() => {
    if (!reportOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [reportOpen]);

  const closeMenu = useCallback(() => setOpen(false), []);
  const closeReport = useCallback(() => {
    setReportOpen(false);
    setReportStep("reasons");
    setSelectedReason(null);
  }, []);

  const handleCopyLink = useCallback(
    async (label = t.linkCopied) => {
      if (!shareUrl) return;
      await copyText(shareUrl, t.promptCopy);
      setStatusMessage({ kind: "copied", label });
    },
    [shareUrl, t.linkCopied, t.promptCopy],
  );

  const openExternal = useCallback((url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  }, []);

  const openInstagram = useCallback(async () => {
    await handleCopyLink(t.linkCopiedInstagram);
    openExternal("https://www.instagram.com/");
    closeMenu();
  }, [closeMenu, handleCopyLink, openExternal, t.linkCopiedInstagram]);

  const openWhatsApp = useCallback(() => {
    openExternal(`https://wa.me/?text=${encodeURIComponent(shareText)}`);
    closeMenu();
  }, [closeMenu, openExternal, shareText]);

  const openMessenger = useCallback(async () => {
    await handleCopyLink(t.linkCopiedMessenger);
    openExternal("https://www.messenger.com/");
    closeMenu();
  }, [closeMenu, handleCopyLink, openExternal, t.linkCopiedMessenger]);

  const openEmail = useCallback(() => {
    const subject = encodeURIComponent(shareTitle);
    const body = encodeURIComponent(shareText);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
    closeMenu();
  }, [closeMenu, shareText, shareTitle]);

  const startReport = useCallback(() => {
    setOpen(false);
    setReportStep("reasons");
    setSelectedReason(null);
    setReportOpen(true);
  }, []);

  const startEdit = useCallback(() => {
    setOpen(false);
    setEditOpen(true);
  }, []);

  const startDelete = useCallback(() => {
    setOpen(false);
    setDeleteError(null);
    setDeleteOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/memories/${memoryId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setDeleteError(t.deleteErrorLabel);
        return;
      }
      setDeleteOpen(false);
      const target = lang === "fr" ? "/memories?lang=fr" : "/memories";
      router.push(target);
      router.refresh();
    } catch {
      setDeleteError(t.deleteErrorLabel);
    } finally {
      setDeleting(false);
    }
  }, [deleting, lang, memoryId, router, t.deleteErrorLabel]);

  const selectReason = useCallback(
    (reason: string) => {
      setSelectedReason(reason);
      setReportStep("confirmation");
      void fetch(`/api/memories/${memoryId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      }).catch(() => {
        // Non-blocking: the confirmation UI is shown regardless.
      });
    },
    [memoryId],
  );

  return (
    <>
      <div ref={rootRef} className={cn("relative ml-auto", className)}>
        <button
          type="button"
          onClick={() => setOpen(value => !value)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/74 transition-colors hover:border-white/14 hover:bg-white/[0.04] hover:text-white"
          aria-label={t.moreOptions}
          aria-haspopup="menu"
          aria-expanded={open}
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden />
        </button>

        {open ? (
          <div
            role="menu"
            className="absolute bottom-full right-0 z-30 mb-2 w-[min(19rem,calc(100vw-2.5rem))] rounded-[24px] border border-white/10 bg-[color:rgba(17,29,22,0.96)] p-2 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.55)] backdrop-blur-xl"
          >
            <button type="button" onClick={() => void openInstagram()} className={MENU_ITEM_CLASS}>
              <Camera className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-white">Instagram</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-white/50">
                  {t.instagramHelp}
                </span>
              </span>
            </button>

            <button type="button" onClick={openWhatsApp} className={MENU_ITEM_CLASS}>
              <MessageCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-white">WhatsApp</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-white/50">
                  {t.whatsappHelp}
                </span>
              </span>
            </button>

            <button type="button" onClick={() => void openMessenger()} className={MENU_ITEM_CLASS}>
              <Send className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-white">Messenger</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-white/50">
                  {t.messengerHelp}
                </span>
              </span>
            </button>

            <button type="button" onClick={openEmail} className={MENU_ITEM_CLASS}>
              <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-white">Email</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-white/50">
                  {t.emailHelp}
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                void handleCopyLink();
                closeMenu();
              }}
              className={MENU_ITEM_CLASS}
            >
              <Link2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-white">{t.copyLink}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-white/50">
                  {t.copyLinkHelp}
                </span>
              </span>
            </button>

            <div className="my-2 h-px bg-white/10" aria-hidden />

            {canEdit ? (
              <button type="button" onClick={startEdit} className={MENU_ITEM_CLASS}>
                <Camera className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-white">{t.editMemory}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-white/50">
                    {t.editMemoryHelp}
                  </span>
                </span>
              </button>
            ) : null}

            {canEdit ? (
              <button type="button" onClick={startDelete} className={MENU_ITEM_CLASS}>
                <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-red-200/90" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-red-100">{t.deleteMemory}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-white/50">
                    {t.deleteMemoryHelp}
                  </span>
                </span>
              </button>
            ) : null}

            {canEdit ? <div className="my-2 h-px bg-white/10" aria-hidden /> : null}

            <button type="button" onClick={startReport} className={MENU_ITEM_CLASS}>
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-200/90" aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-red-100">{t.reportMemory}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-white/50">
                  {t.reportMemoryHelp}
                </span>
              </span>
            </button>
          </div>
        ) : null}

        {statusMessage ? (
          <div className="pointer-events-none absolute right-0 top-full z-20 mt-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-white/74 backdrop-blur-md">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
            <span>{statusMessage.label}</span>
          </div>
        ) : null}
      </div>

      {isMounted && reportOpen
        ? createPortal(
        <div
          className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[color:rgba(12,20,14,0.22)] p-4 backdrop-blur-2xl"
          onClick={closeReport}
        >
          {reportStep === "reasons" ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="report-memory-title"
              className="isolate w-full max-w-4xl overflow-hidden rounded-[34px] border border-white/10 bg-[linear-gradient(180deg,rgba(34,52,41,0.985)_0%,rgba(18,28,22,0.992)_100%)] font-ticker text-white shadow-[0_32px_90px_-30px_rgba(0,0,0,0.72)] backdrop-blur-2xl"
              onClick={event => event.stopPropagation()}
            >
              <div className="grid grid-cols-[3rem_1fr_3rem] items-center border-b border-white/10 px-4 py-4 md:px-6">
                <button
                  type="button"
                  onClick={closeReport}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-transparent text-white/88 transition-colors hover:border-white/10 hover:bg-white/[0.04] hover:text-white"
                  aria-label={t.closeDialog}
                >
                  <X className="h-8 w-8" strokeWidth={1.75} aria-hidden />
                </button>
                <h2
                  id="report-memory-title"
                  className="text-center text-[1.25rem] font-semibold tracking-tight text-white/92 md:text-[1.4rem]"
                >
                  {t.report}
                </h2>
                <span aria-hidden />
              </div>

              <div className="border-b border-white/10 px-6 py-6 md:px-9">
                <p className="text-[1.75rem] font-semibold tracking-tight text-white/92 md:text-[1.9rem]">
                  {t.whyReport}
                </p>
              </div>

              <div className="divide-y divide-white/10">
                {reportReasons.map(reason => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => selectReason(reason)}
                    className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left transition-colors hover:bg-white/[0.04] md:px-9"
                  >
                    <span className="text-[0.98rem] leading-tight text-white/88 md:text-[1.02rem]">
                      {reason}
                    </span>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-white/28"
                      strokeWidth={1.75}
                      aria-hidden
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="report-memory-confirmation-title"
              className="isolate w-full max-w-4xl overflow-hidden rounded-[34px] border border-white/10 bg-[linear-gradient(180deg,rgba(34,52,41,0.985)_0%,rgba(18,28,22,0.992)_100%)] font-ticker text-white shadow-[0_32px_90px_-30px_rgba(0,0,0,0.72)] backdrop-blur-2xl"
              onClick={event => event.stopPropagation()}
            >
              <div className="px-6 pb-5 pt-8 text-center md:px-10 md:pb-7 md:pt-10">
                <div className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-xl">
                  <CheckCircle2
                    className="h-10 w-10 text-emerald-100/90 md:h-11 md:w-11"
                    strokeWidth={1.8}
                    aria-hidden
                  />
                </div>
                <h2
                  id="report-memory-confirmation-title"
                  className="mt-5 text-[1.95rem] font-semibold tracking-tight text-white/92 md:text-[2.05rem]"
                >
                  {t.thanks}
                </h2>
                <p className="mx-auto mt-3 max-w-2xl text-[0.98rem] leading-relaxed text-white/62 md:text-[1.08rem]">
                  {t.standards}
                </p>
                {selectedReason ? (
                  <p className="mt-4 inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-white/58">
                    {t.reason} · {selectedReason}
                  </p>
                ) : null}
              </div>

              <div className="border-t border-white/10">
                <div className="border-b border-white/10 px-6 py-5 md:px-9">
                  <p className="text-[1rem] font-medium text-white/88 md:text-[1.04rem]">
                    {t.continue}
                  </p>
                </div>

                <Link
                  href={lang === "fr" ? "/memories/community-standards?lang=fr" : "/memories/community-standards"}
                  onClick={closeReport}
                  className="flex items-center justify-between gap-6 px-6 py-5 transition-colors hover:bg-white/[0.04] md:px-9"
                >
                  <span className="text-[1rem] leading-tight text-white/88 md:text-[1.04rem]">
                    {t.learnMore}
                  </span>
                  <ChevronRight
                    className="h-5 w-5 shrink-0 text-white/28"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                </Link>
              </div>

              <div className="px-6 pb-6 pt-5 md:px-9 md:pb-8">
                <button
                  type="button"
                  onClick={closeReport}
                  className="inline-flex w-full items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] px-5 py-3.5 text-[1rem] font-semibold text-white/92 transition-colors hover:border-white/14 hover:bg-white/[0.08] hover:text-white"
                >
                  {t.close}
                </button>
              </div>
            </div>
          )}
        </div>
          ,
          document.body,
        )
        : null}

      {isMounted && deleteOpen
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[color:rgba(12,20,14,0.42)] p-4 backdrop-blur-2xl"
              onClick={() => {
                if (!deleting) setDeleteOpen(false);
              }}
            >
              <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-memory-title"
                className="w-full max-w-md rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(34,52,41,0.985)_0%,rgba(18,28,22,0.992)_100%)] p-6 font-ticker text-white shadow-[0_32px_90px_-30px_rgba(0,0,0,0.72)] md:p-7"
                onClick={event => event.stopPropagation()}
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-red-200/20 bg-red-200/[0.06]">
                  <Trash2 className="h-5 w-5 text-red-200/90" aria-hidden />
                </div>
                <h2
                  id="delete-memory-title"
                  className="mt-4 text-[1.35rem] font-bold leading-tight tracking-tight text-white"
                >
                  {t.deleteTitle}
                </h2>
                <p className="mt-2 font-sans text-sm leading-relaxed text-white/65">
                  {t.deleteBody}
                </p>
                {deleteError ? (
                  <p className="mt-3 rounded-xl border border-red-400/20 bg-red-950/30 px-3 py-2 font-sans text-xs text-red-200/90">
                    {deleteError}
                  </p>
                ) : null}
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row-reverse">
                  <button
                    type="button"
                    onClick={() => void confirmDelete()}
                    disabled={deleting}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-red-300/30 bg-red-500/85 px-4 py-2.5 font-sans text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                    {deleting ? t.deleting : t.deleteConfirm}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteOpen(false)}
                    disabled={deleting}
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 font-sans text-sm font-semibold text-white/80 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-white disabled:opacity-60"
                  >
                    {t.cancel}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      <EditMemoryModal
        open={editOpen}
        lang={lang}
        memoryId={memoryId}
        initialDescription={description}
        initialMedia={media
          .map(item => ({
            id: item.id,
            src: item.mediumUrl ?? item.smallUrl ?? item.url ?? "",
          }))
          .filter(item => Boolean(item.src))}
        onClose={() => setEditOpen(false)}
      />
    </>
  );
}
