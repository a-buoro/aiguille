"use client";

import Link from "next/link";
import { Heart, MessageCircle, Repeat2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { CardImageCarousel } from "./card-image-carousel";
import { ProfileAvatar } from "./profile-avatar";
import type { BentoSize, MemoryCardModel } from "./memory-types";

/**
 * Pinterest-style masonry: each card is just its photo at a fixed aspect
 * ratio (varied per bento size for visual rhythm). Author, actions and
 * caption are hidden by default and revealed as an overlay on hover/focus
 * so the photo stays the hero. Touch devices (no hover) always show a
 * compact version of the overlay so the info stays reachable.
 */
const imageShell: Record<BentoSize, string> = {
  featured: "aspect-[3/4]",
  wide: "aspect-[4/3]",
  tall: "aspect-[3/5]",
  default: "aspect-[4/5]",
};

const headlineCls: Record<BentoSize, string> = {
  featured: "text-[1rem] sm:text-[1.15rem]",
  wide: "text-[0.95rem] sm:text-[1.05rem]",
  tall: "text-[0.9rem] sm:text-[0.98rem]",
  default: "text-[0.88rem]",
};

const captionClamp: Record<BentoSize, string> = {
  featured: "line-clamp-2",
  wide: "line-clamp-1",
  tall: "line-clamp-2",
  default: "line-clamp-1",
};

/** Reveal on hover/focus (mouse devices) or always-on for touch devices. */
const OVERLAY_REVEAL =
  "opacity-0 translate-y-1 transition-[opacity,transform] duration-250 ease-out motion-reduce:transition-none group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 [@media(hover:none)]:opacity-100 [@media(hover:none)]:translate-y-0";

function renderHeadline(memory: MemoryCardModel): ReactNode {
  if (memory.category === "GAMEDAY" && memory.match) {
    const { team1Name, team2Name, score1, score2 } = memory.match;
    if (score1 != null && score2 != null) {
      return (
        <>
          {team1Name} <span className="tabular-nums">{score1}</span>
          <span className="mx-[0.18em] align-[0.05em] text-[0.68em] text-white/80">–</span>
          <span className="tabular-nums">{score2}</span> {team2Name}
        </>
      );
    }
  }
  return memory.headline;
}

export function MemoryCard({
  memory,
  style,
  className,
  bentoSize = "default",
  interactive = true,
  imageSizes = "(max-width: 768px) 100vw, 50vw",
}: {
  memory: MemoryCardModel;
  style?: CSSProperties;
  className?: string;
  bentoSize?: BentoSize;
  interactive?: boolean;
  imageSizes?: string;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const viewTrackedRef = useRef(false);
  const lang = memory.lang ?? "en";
  const href = lang === "fr" ? `/memories/${memory.id}?lang=fr` : `/memories/${memory.id}`;
  const profileHref =
    lang === "fr" ? `/profiles/${memory.profileHandle}?lang=fr` : `/profiles/${memory.profileHandle}`;
  const commentHref = `${href}#memory-comments`;

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(memory.likeCount);
  const [likePending, setLikePending] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [repostPending, setRepostPending] = useState(false);

  useEffect(() => {
    setLikeCount(memory.likeCount);
  }, [memory.likeCount]);

  const onToggleLike = useCallback(
    async (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (!interactive || likePending) return;

      const previousLiked = liked;
      const previousCount = likeCount;
      const optimisticLiked = !previousLiked;
      setLiked(optimisticLiked);
      setLikeCount(Math.max(0, previousCount + (optimisticLiked ? 1 : -1)));
      setLikePending(true);

      try {
        const response = await fetch(`/api/photos/${memory.id}/like`, { method: "POST" });
        if (!response.ok) {
          setLiked(previousLiked);
          setLikeCount(previousCount);
          return;
        }
        const payload = (await response.json()) as { liked: boolean; likeCount: number };
        setLiked(payload.liked);
        setLikeCount(payload.likeCount);
      } catch {
        setLiked(previousLiked);
        setLikeCount(previousCount);
      } finally {
        setLikePending(false);
      }
    },
    [interactive, likeCount, liked, likePending, memory.id],
  );

  const onToggleRepost = useCallback(
    async (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (!interactive || repostPending) return;
      const prev = reposted;
      setReposted(!prev);
      setRepostPending(true);
      try {
        const res = await fetch(`/api/memories/${memory.id}/repost`, { method: "POST" });
        if (!res.ok) { setReposted(prev); return; }
        const payload = (await res.json()) as { reposted: boolean };
        setReposted(payload.reposted);
      } catch {
        setReposted(prev);
      } finally {
        setRepostPending(false);
      }
    },
    [interactive, memory.id, repostPending, reposted],
  );

  const slides: Array<{
    id: string;
    src: string;
    srcSet?: string;
    sizes?: string;
    alt?: string;
  }> = [];

  for (const item of memory.media) {
    const src = item.smallUrl ?? item.mediumUrl ?? item.url;
    if (!src) continue;
    const srcSet = [
      item.smallUrl ? `${item.smallUrl} 600w` : null,
      item.mediumUrl ? `${item.mediumUrl} 1200w` : null,
    ]
      .filter(Boolean)
      .join(", ");

    slides.push({
      id: item.id,
      src,
      srcSet: srcSet || undefined,
      sizes: imageSizes,
      alt: item.caption ?? "",
    });
  }

  const t = {
    like: lang === "fr" ? "Aimer" : "Like",
    liked: lang === "fr" ? "Aimé" : "Liked",
    comment: lang === "fr" ? "Commenter" : "Comment",
    repost: lang === "fr" ? "Repartager" : "Repost",
    reposted: lang === "fr" ? "Reposté" : "Reposted",
    open: lang === "fr" ? "Voir le souvenir" : "Open memory",
  };

  const shellClassName = cn(
    "aiguille-fade-up group relative block w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-black/15 transition-[border-color,box-shadow] duration-300 hover:border-white/16 hover:shadow-lg hover:shadow-black/25 motion-reduce:transition-none md:rounded-3xl",
    imageShell[bentoSize],
    className,
    !interactive && "cursor-default",
  );

  useEffect(() => {
    if (!cardRef.current || viewTrackedRef.current) return;
    let timer: number | null = null;
    const observer = new IntersectionObserver(
      entries => {
        const first = entries[0];
        if (!first) return;
        if (first.intersectionRatio >= 0.5 && !viewTrackedRef.current) {
          timer = window.setTimeout(() => {
            viewTrackedRef.current = true;
            void fetch(`/api/photos/${memory.id}/view`, { method: "POST" });
          }, 1000);
        } else if (timer != null) {
          window.clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: [0.5] },
    );
    observer.observe(cardRef.current);
    return () => {
      observer.disconnect();
      if (timer != null) window.clearTimeout(timer);
    };
  }, [memory.id]);

  const authorLabel = `@${memory.profileHandle}`;

  return (
    <article ref={cardRef} className={shellClassName} style={style}>
      {/* Photo — the hero, fills the entire card */}
      {slides.length > 0 ? (
        <CardImageCarousel
          slides={slides}
          className="transition-transform duration-500 ease-out motion-reduce:transition-none group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#2d4a38] via-[#1b3022] to-[#0f1a14]"
          aria-hidden
        />
      )}

      {/* Base click target — whole card opens the memory (behind overlays) */}
      {interactive ? (
        <Link href={href} className="absolute inset-0 z-0" aria-label={t.open} />
      ) : null}

      {interactive ? (
        <>
          {/* Author overlay — top, revealed on hover/focus (always on touch) */}
          <div
            className={cn(
              "pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-2 bg-gradient-to-b from-black/70 via-black/15 to-transparent p-2.5",
              OVERLAY_REVEAL,
            )}
          >
            <Link href={profileHref} className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-full">
              <ProfileAvatar
                displayName={authorLabel}
                handle={memory.profileHandle}
                imageUrl={null}
                className="h-7 w-7 shrink-0 text-[10px]"
              />
              <span className="truncate text-[0.82rem] font-semibold leading-none text-white drop-shadow-sm">
                {authorLabel}
              </span>
            </Link>
          </div>

          {/* Actions + caption overlay — bottom, revealed on hover/focus (always on touch) */}
          <div
            className={cn(
              "pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1.5 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pb-2 pt-8",
              OVERLAY_REVEAL,
            )}
          >
            <p
              className={cn(
                "font-ticker font-bold leading-snug tracking-tight text-white drop-shadow-sm",
                headlineCls[bentoSize],
                captionClamp[bentoSize],
              )}
            >
              {renderHeadline(memory)}
            </p>
            <div className="-mx-1 flex items-center gap-0.5">
              <button
                type="button"
                onClick={onToggleLike}
                disabled={likePending}
                aria-pressed={liked}
                aria-label={liked ? t.liked : t.like}
                className={cn(
                  "pointer-events-auto inline-flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-full px-2 text-white/85 transition-colors hover:bg-white/[0.12] disabled:opacity-50",
                  liked && "text-rose-300",
                )}
              >
                <Heart className={cn("h-4 w-4", liked && "fill-current")} aria-hidden />
                {likeCount > 0 ? (
                  <span className="text-[10px] font-semibold tabular-nums">{likeCount}</span>
                ) : null}
              </button>
              <Link
                href={commentHref}
                className="pointer-events-auto inline-flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-full px-2 text-white/85 transition-colors hover:bg-white/[0.12]"
                aria-label={t.comment}
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                {memory.commentCount > 0 ? (
                  <span className="text-[10px] font-semibold tabular-nums">{memory.commentCount}</span>
                ) : null}
              </Link>
              <button
                type="button"
                onClick={onToggleRepost}
                disabled={repostPending}
                aria-pressed={reposted}
                aria-label={reposted ? t.reposted : t.repost}
                className={cn(
                  "pointer-events-auto inline-flex min-h-8 min-w-8 items-center justify-center rounded-full px-2 text-white/85 transition-colors hover:bg-white/[0.12] disabled:opacity-50",
                  reposted && "text-emerald-300",
                )}
              >
                <Repeat2 className="h-4 w-4" aria-hidden />
              </button>
              <span className="ml-auto pr-1.5 text-[10px] font-semibold tabular-nums text-white/70">
                {memory.rating}★
              </span>
            </div>
          </div>
        </>
      ) : (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-3 pb-2.5 pt-8">
          <p
            className={cn(
              "font-ticker font-bold leading-snug tracking-tight text-white drop-shadow-sm",
              headlineCls[bentoSize],
              captionClamp[bentoSize],
            )}
          >
            {renderHeadline(memory)}
          </p>
        </div>
      )}
    </article>
  );
}
