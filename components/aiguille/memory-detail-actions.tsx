"use client";

import { Heart, MessageCircle, Repeat2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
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
  initialReposted?: boolean;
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
  initialReposted = false,
  className,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [likePending, setLikePending] = useState(false);
  const [reposted, setReposted] = useState(initialReposted);
  const [repostPending, setRepostPending] = useState(false);
  const t = {
    liked: lang === "fr" ? "Aimé" : "Liked",
    like: lang === "fr" ? "Aimer" : "Like",
    comment: lang === "fr" ? "Commenter" : "Comment",
    reposted: lang === "fr" ? "Reposté" : "Reposted",
    repost: lang === "fr" ? "Repartager" : "Repost",
  };

  const onToggleRepost = useCallback(async () => {
    if (repostPending) return;
    const previousReposted = reposted;
    setReposted(!previousReposted);
    setRepostPending(true);
    try {
      const response = await fetch(`/api/memories/${memoryId}/repost`, {
        method: "POST",
      });
      if (!response.ok) {
        setReposted(previousReposted);
        return;
      }
      const payload = (await response.json()) as { reposted: boolean };
      setReposted(payload.reposted);
      router.refresh();
    } catch {
      setReposted(previousReposted);
    } finally {
      setRepostPending(false);
    }
  }, [memoryId, repostPending, reposted, router]);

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
        onClick={() => void onToggleRepost()}
        className={cn(
          ACTION_CLASS_NAME,
          reposted && "border-emerald-200/35 bg-emerald-200/10 text-emerald-100",
        )}
        aria-pressed={reposted}
        disabled={repostPending}
      >
        <Repeat2 className="h-4 w-4" aria-hidden />
        <span>{reposted ? t.reposted : t.repost}</span>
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
