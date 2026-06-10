"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useSearchParams } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";

import { cn } from "@/lib/utils";

type MemoryComment = {
  id: string;
  body: string;
  likeCount: number;
  likedByViewer: boolean;
  createdAt: string;
  author: {
    handle: string;
    displayName: string;
    image: string | null;
  };
};

import { ProfileAvatar } from "@/components/aiguille/profile-avatar";

function formatCommentDate(value: string, lang: "fr" | "en") {
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-US", {
    dateStyle: "medium",
  }).format(new Date(value));
}

export function MemoryComments({
  memoryId,
  initialComments,
}: {
  memoryId: string;
  initialComments: MemoryComment[];
}) {
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const [comments, setComments] = useState(initialComments);
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const t = {
    title: lang === "fr" ? "Commentaires" : "Comments",
    empty:
      lang === "fr"
        ? "Aucun commentaire pour le moment."
        : "No comments yet.",
    placeholder:
      lang === "fr"
        ? "Ajoute un commentaire respectueux..."
        : "Add a respectful comment...",
    submit: lang === "fr" ? "Publier" : "Post",
    like: lang === "fr" ? "Aimer" : "Like",
    liked: lang === "fr" ? "Aimé" : "Liked",
    error: lang === "fr" ? "Impossible de publier ce commentaire." : "Could not post this comment.",
    signInPrompt:
      lang === "fr"
        ? "Connecte-toi pour laisser un commentaire."
        : "Sign in to leave a comment.",
    signIn: lang === "fr" ? "Se connecter" : "Sign in",
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || pending) return;

    setPending(true);
    setError(null);
    setNeedsSignIn(false);
    try {
      const response = await fetch(`/api/memories/${memoryId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed }),
      });
      if (response.status === 401) {
        setNeedsSignIn(true);
        return;
      }
      if (!response.ok) {
        setError(t.error);
        return;
      }
      const payload = (await response.json()) as { comment: MemoryComment };
      setComments(previous => [...previous, payload.comment]);
      setBody("");
    } catch {
      setError(t.error);
    } finally {
      setPending(false);
    }
  }

  async function onToggleLike(commentId: string) {
    const previousComment = comments.find(comment => comment.id === commentId);
    if (!previousComment) return;

    setComments(previous =>
      previous.map(comment => {
        if (comment.id !== commentId) return comment;
        const nextLiked = !comment.likedByViewer;
        return {
          ...comment,
          likedByViewer: nextLiked,
          likeCount: Math.max(0, comment.likeCount + (nextLiked ? 1 : -1)),
        };
      }),
    );

    if (!previousComment) return;

    try {
      const response = await fetch(`/api/comments/${commentId}/like`, {
        method: "POST",
      });
      if (!response.ok) {
        setComments(previous =>
          previous.map(comment => (comment.id === commentId ? previousComment : comment)),
        );
        return;
      }

      const payload = (await response.json()) as { liked: boolean; likeCount: number };
      setComments(previous =>
        previous.map(comment =>
          comment.id === commentId
            ? {
                ...comment,
                likedByViewer: payload.liked,
                likeCount: payload.likeCount,
              }
            : comment,
        ),
      );
    } catch {
      setComments(previous =>
        previous.map(comment => (comment.id === commentId ? previousComment : comment)),
      );
    }
  }

  return (
    <section
      id="memory-comments"
      className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-md md:rounded-[30px] md:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-ticker text-lg font-bold tracking-tight text-white">{t.title}</h2>
        <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
          {comments.length}
        </span>
      </div>

      <form className="mt-4 space-y-3" onSubmit={onSubmit}>
        <label className="block">
          <span className="sr-only">{t.placeholder}</span>
          <textarea
            value={body}
            onChange={event => setBody(event.target.value)}
            maxLength={800}
            rows={3}
            placeholder={t.placeholder}
            className="w-full resize-none rounded-2xl border border-white/12 bg-black/12 px-3 py-3 text-sm leading-relaxed text-white placeholder:text-white/35 focus:border-white/30 focus:outline-none"
          />
        </label>
        <div className="flex items-center justify-between gap-3">
          {needsSignIn ? (
            <p className="flex items-center gap-2 text-xs text-white/65">
              {t.signInPrompt}{" "}
              <Link
                href={`/memories/sign-in?signInBack=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname + window.location.search : "")}`}
                className="font-semibold text-white underline underline-offset-2 hover:text-white/80"
              >
                {t.signIn}
              </Link>
            </p>
          ) : error ? (
            <p className="text-xs text-red-200/90">{error}</p>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={pending || !body.trim()}
            className="rounded-full bg-white px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#1b3022] transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t.submit}
          </button>
        </div>
      </form>

      <div className="mt-5 space-y-4">
        {comments.length ? (
          comments.map(comment => (
            <article key={comment.id} className="flex gap-3">
              <Link href={`/profiles/${comment.author.handle}`} className="shrink-0">
                <ProfileAvatar
                  displayName={comment.author.displayName}
                  handle={comment.author.handle}
                  imageUrl={comment.author.image}
                  className="h-9 w-9 text-[10px]"
                />
              </Link>
              <div className="min-w-0 flex-1 rounded-2xl bg-black/10 px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Link
                    href={`/profiles/${comment.author.handle}`}
                    className="text-sm font-semibold text-white hover:text-white/75"
                  >
                    @{comment.author.handle}
                  </Link>
                  <span className="text-[10px] uppercase tracking-[0.16em] text-white/38">
                    {formatCommentDate(comment.createdAt, lang)}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-white/78 [overflow-wrap:anywhere]">
                  {comment.body}
                </p>
                <div className="mt-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => void onToggleLike(comment.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors",
                      comment.likedByViewer
                        ? "border-rose-200/35 bg-rose-200/10 text-rose-100"
                        : "border-white/10 bg-white/[0.03] text-white/55 hover:border-white/20 hover:text-white/75",
                    )}
                    aria-pressed={comment.likedByViewer}
                  >
                    <Heart
                      className={cn("h-3.5 w-3.5", comment.likedByViewer && "fill-current")}
                      aria-hidden
                    />
                    <span>{comment.likedByViewer ? t.liked : t.like}</span>
                    <span
                      className={cn(
                        "tabular-nums",
                        comment.likedByViewer ? "text-rose-100/80" : "text-white/45",
                      )}
                    >
                      {comment.likeCount}
                    </span>
                  </button>
                </div>
              </div>
            </article>
          ))
        ) : (
          <p className="text-sm text-white/50">{t.empty}</p>
        )}
      </div>
    </section>
  );
}
