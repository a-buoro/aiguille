"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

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

export function NotificationBell() {
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const t = {
    label: lang === "fr" ? "Notifications" : "Notifications",
    empty: lang === "fr" ? "Aucune notification." : "No notifications.",
    loading: lang === "fr" ? "Chargement..." : "Loading...",
  };

  useEffect(() => {
    function onDocumentClick(event: MouseEvent) {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, []);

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

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={t.label}
        aria-expanded={open}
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
            {Math.min(unreadCount, 9)}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-30 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-[#173023]/95 p-2 text-left shadow-2xl shadow-black/35 backdrop-blur-md">
          <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
            {t.label}
          </p>
          {loading ? <p className="px-2 py-3 text-sm text-white/50">{t.loading}</p> : null}
          {!loading && items.length === 0 ? (
            <p className="px-2 py-3 text-sm text-white/50">{t.empty}</p>
          ) : null}
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {items.map(item => (
              <Link
                key={item.id}
                href={notificationHref(item, lang)}
                className="block rounded-xl px-2 py-2.5 text-sm text-white/78 transition-colors hover:bg-white/[0.06] hover:text-white"
                onClick={() => setOpen(false)}
              >
                <span className="block leading-snug">{notificationLabel(item, lang)}</span>
                {item.memory ? (
                  <span className="mt-1 block truncate text-xs text-white/42">{item.memory.title}</span>
                ) : null}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
