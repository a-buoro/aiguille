"use client";

import { Heart, MessageCircle, Repeat2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { cn } from "@/lib/utils";

import { MemoryOverflowMenu } from "./memory-overflow-menu";

type Props = {
  memoryId: string;
  commentHref: string;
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
  initialLiked?: boolean;
  initialLikeCount?: number;
  className?: string;
};

const ACTION_CLASS_NAME =
  "inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-white/78 transition-colors hover:border-white/14 hover:bg-white/[0.04] hover:text-white";

export function MemoryDetailActions({
  memoryId,
  commentHref,
  shareTitle,
  authorHandle,
  canEdit = false,
  description = "",
  media = [],
  initialLiked = false,
  initialLikeCount = 0,
  className,
}: Props) {
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [likePending, setLikePending] = useState(false);
  const [shared, setShared] = useState(false);
  const t = {
    copyPrompt: lang === "fr" ? "Copie ce lien" : "Copy this link",
    liked: lang === "fr" ? "Aimé" : "Liked",
    like: lang === "fr" ? "Aimer" : "Like",
    comment: lang === "fr" ? "Commenter" : "Comment",
    copied: lang === "fr" ? "Copié" : "Copied",
    repost: lang === "fr" ? "Repartager" : "Repost",
  };

  const handleShare = useCallback(async () => {
    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          url,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        window.prompt(t.copyPrompt, url);
        return;
      }

      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      console.error("[memory-share]", error);
    }
  }, [shareTitle, t.copyPrompt]);

  const onToggleLike = useCallback(async () => {
    if (likePending) return;
    const previousLiked = liked;
    const previousLikeCount = likeCount;
    const optimisticLiked = !previousLiked;
    setLiked(optimisticLiked);
    setLikeCount(Math.max(0, previousLikeCount + (optimisticLiked ? 1 : -1)));
    setLikePending(true);
    try {
      const response = await fetch(`/api/photos/${memoryId}/like`, {
        method: "POST",
      });
      if (!response.ok) {
        setLiked(previousLiked);
        setLikeCount(previousLikeCount);
        return;
      }
      const payload = (await response.json()) as { liked: boolean; likeCount: number };
      setLiked(payload.liked);
      setLikeCount(payload.likeCount);
    } catch {
      setLiked(previousLiked);
      setLikeCount(previousLikeCount);
    } finally {
      setLikePending(false);
    }
  }, [likeCount, liked, likePending, memoryId]);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <button
        type="button"
        onClick={() => void onToggleLike()}
        className={cn(
          ACTION_CLASS_NAME,
          liked && "border-rose-200/35 bg-rose-200/10 text-rose-100",
        )}
        aria-pressed={liked}
        disabled={likePending}
      >
        <Heart
          className={cn("h-4 w-4", liked && "fill-current")}
          aria-hidden
        />
        <span>{liked ? t.liked : t.like}</span>
        <span className="tabular-nums text-white/55">{likeCount}</span>
      </button>

      <a href={commentHref} className={ACTION_CLASS_NAME}>
        <MessageCircle className="h-4 w-4" aria-hidden />
        <span>{t.comment}</span>
      </a>

      <button
        type="button"
        onClick={() => void handleShare()}
        className={cn(
          ACTION_CLASS_NAME,
          shared && "border-emerald-200/35 bg-emerald-200/10 text-emerald-100",
        )}
      >
        <Repeat2 className="h-4 w-4" aria-hidden />
        <span>{shared ? t.copied : t.repost}</span>
      </button>

      <MemoryOverflowMenu
        memoryId={memoryId}
        shareTitle={shareTitle}
        authorHandle={authorHandle}
        canEdit={canEdit}
        description={description}
        media={media}
      />
    </div>
  );
}
