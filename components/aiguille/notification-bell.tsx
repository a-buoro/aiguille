"use client";

import Link from "next/link";
import { Bell, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type NotificationItem = {
  id: string;
  type: "LIKE" | "COMMENT" | "FOLLOW";
  read: boolean;
  createdAt: string;
  actor: { handle: string; displayName: string } | null;
  memory: { id: string; title: string } | null;
  comment: { body: string } | null;
};

function notificationLabel(notification: NotificationItem, lang: "fr" | "en") {
  const actor = notification.actor?.displayName ?? (lang === "fr" ? "Quelqu'un" : "Someone");
  if (notification.type === "LIKE") {
    if (notification.comment) {
      return lang === "fr" ? `${actor} a aimé ton commentaire` : `${actor} liked your comment`;
    }
    return lang === "fr" ? `${actor} a aimé ton souvenir` : `${actor} liked your memory`;
  }
  if (notification.type === "COMMENT") {
    return lang === "fr" ? `${actor} a commenté ton souvenir` : `${actor} commented on your memory`;
  }
  return lang === "fr" ? `${actor} te suit maintenant` : `${actor} followed you`;
}

function notificationHref(notification: NotificationItem, lang: "fr" | "en") {
  const suffix = lang === "fr" ? "?lang=fr" : "";
  if (notification.memory) {
    return `/memories/${notification.memory.id}${suffix}#memory-comments`;
  }
  if (notification.actor) {
    return `/profiles/${notification.actor.handle}${suffix}`;
  }
  return `/memories${suffix}`;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isMobile;
}

function NotificationList({
  items,
  lang,
  loading,
  empty,
  loadingLabel,
  onItemClick,
}: {
  items: NotificationItem[];
  lang: "fr" | "en";
  loading: boolean;
  empty: string;
  loadingLabel: string;
  onItemClick: () => void;
}) {
  if (loading) {
    return <p className="px-3 py-4 text-sm text-white/50">{loadingLabel}</p>;
  }
  if (items.length === 0) {
    return <p className="px-3 py-6 text-center text-sm text-white/50">{empty}</p>;
  }
  return (
    <div className="space-y-0.5">
      {items.map(item => (
        <Link
          key={item.id}
          href={notificationHref(item, lang)}
          className="block rounded-xl px-3 py-3 text-sm text-white/78 transition-colors active:bg-white/[0.08] hover:bg-white/[0.06] hover:text-white"
          onClick={onItemClick}
        >
          <span className="block leading-snug">{notificationLabel(item, lang)}</span>
          {item.memory ? (
            <span className="mt-1 block truncate text-xs text-white/42">{item.memory.title}</span>
          ) : null}
        </Link>
      ))}
    </div>
  );
}

export function NotificationBell() {
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [panelPos, setPanelPos] = useState<{ top: number; right: number } | null>(null);
  const isMobile = useIsMobile();

  const t = {
    label: lang === "fr" ? "Notifications" : "Notifications",
    empty: lang === "fr" ? "Aucune notification." : "No notifications.",
    loading: lang === "fr" ? "Chargement…" : "Loading…",
    close: lang === "fr" ? "Fermer" : "Close",
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    if (isMobile) document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, isMobile]);

  useEffect(() => {
    if (!open || isMobile || !buttonRef.current) return;
    function updatePosition() {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPanelPos({
        top: rect.bottom + 8,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    }
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, isMobile]);

  async function loadNotifications(markRead: boolean) {
    setLoading(true);
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      if (!response.ok) return;
      const payload = (await response.json()) as {
        notifications: NotificationItem[];
        unreadCount: number;
      };
      setItems(payload.notifications);
      setUnreadCount(payload.unreadCount);
      if (markRead && payload.unreadCount > 0) {
        void fetch("/api/notifications", { method: "PATCH" }).then(() => setUnreadCount(0));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadNotifications(false);
  }, []);

  const panelContent = (
    <>
      <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
        {t.label}
      </p>
      <div className={isMobile ? "overflow-y-auto overscroll-contain px-1 pb-2" : "max-h-80 space-y-0.5 overflow-y-auto px-1 pb-1"}>
        <NotificationList
          items={items}
          lang={lang}
          loading={loading}
          empty={t.empty}
          loadingLabel={t.loading}
          onItemClick={() => setOpen(false)}
        />
      </div>
    </>
  );

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={t.label}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          const nextOpen = !open;
          setOpen(nextOpen);
          if (nextOpen) void loadNotifications(true);
        }}
        className="relative inline-flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-white/75 transition-colors hover:border-white/16 hover:bg-white/[0.06] hover:text-white"
      >
        <Bell className="h-4 w-4" aria-hidden />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-rose-200 px-1.5 py-0.5 text-[10px] font-bold text-[#1b3022]">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open && mounted
        ? createPortal(
            isMobile ? (
              <div className="fixed inset-0 z-[120]" role="presentation">
                <button
                  type="button"
                  aria-label={t.close}
                  className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
                  onClick={() => setOpen(false)}
                />
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label={t.label}
                  className="absolute inset-x-0 bottom-0 flex max-h-[min(78dvh,28rem)] flex-col rounded-t-[28px] border-t border-white/10 bg-[#162a1d] shadow-[0_-16px_48px_rgba(0,0,0,0.45)]"
                >
                  <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3">
                    <p className="font-ticker text-base font-bold tracking-tight text-white">
                      {t.label}
                    </p>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label={t.close}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/75"
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2">
                    <NotificationList
                      items={items}
                      lang={lang}
                      loading={loading}
                      empty={t.empty}
                      loadingLabel={t.loading}
                      onItemClick={() => setOpen(false)}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="fixed inset-0 z-[120]" role="presentation">
                <button
                  type="button"
                  aria-label={t.close}
                  className="absolute inset-0"
                  onClick={() => setOpen(false)}
                />
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label={t.label}
                  style={
                    panelPos
                      ? { top: panelPos.top, right: panelPos.right }
                      : undefined
                  }
                  className="absolute w-[min(20rem,calc(100vw-1rem))] rounded-2xl border border-white/10 bg-[#173023]/98 p-2 text-left shadow-2xl shadow-black/40 backdrop-blur-md"
                >
                  {panelContent}
                </div>
              </div>
            ),
            document.body,
          )
        : null}
    </div>
  );
}
