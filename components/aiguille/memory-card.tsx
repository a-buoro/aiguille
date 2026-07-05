"use client";

import Link from "next/link";
import { Heart, MessageCircle, Repeat2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { CardImageCarousel } from "./card-image-carousel";
import { ProfileAvatar } from "./profile-avatar";
import type { BentoSize, MemoryCardModel } from "./memory-types";

/**
 * Photo shells adapt to fixed grid auto-rows (260px).
 * featured/tall are row-span-2 → cell height = 540px → photo fills remaining after header+footer.
 * wide/default are row-span-1 → cell height = 260px.
 */
const imageShell: Record<BentoSize, string> = {
  featured: "min-h-0 flex-1",      // fills the flex-col space between header and footer
  wide: "aspect-[16/10]",           // fixed ratio on single-height wide card
  tall: "min-h-0 flex-1",           // fills the flex-col space on double-height tall card
  default: "aspect-[3/4]",          // portrait on single-height card
};

const headlineCls: Record<BentoSize, string> = {
  featured: "text-[1.1rem] sm:text-[1.35rem] md:text-[1.5rem]",
  wide: "text-[1.05rem] sm:text-[1.2rem]",
  tall: "text-[1rem] sm:text-[1.05rem]",
  default: "text-[0.98rem]",
};

const captionClamp: Record<BentoSize, string> = {
  featured: "line-clamp-3",
  wide: "line-clamp-2",
  tall: "line-clamp-2",
  default: "line-clamp-2",
};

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

  const t = {
    like: lang === "fr" ? "Aimer" : "Like",
    liked: lang === "fr" ? "Aimé" : "Liked",
    comment: lang === "fr" ? "Commenter" : "Comment",
    repost: lang === "fr" ? "Repartager" : "Repost",
    reposted: lang === "fr" ? "Reposté" : "Reposted",
  };

  const shellClassName = cn(
    "aiguille-fade-up group flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-black/10 transition-[border-color,box-shadow] duration-300 hover:border-white/14 hover:shadow-lg hover:shadow-black/25 motion-reduce:transition-none md:rounded-3xl",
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
      {/* Author header */}
      <Link
        href={profileHref}
        className="flex shrink-0 min-h-11 items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-white/[0.03] sm:px-4"
      >
        <ProfileAvatar
          displayName={authorLabel}
          handle={memory.profileHandle}
          imageUrl={null}
          className="h-9 w-9 shrink-0 text-[11px] sm:h-10 sm:w-10"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-none text-white sm:text-[0.95rem]">
            {authorLabel}
          </p>
          <p className="mt-1 truncate text-[10px] font-medium uppercase tracking-[0.16em] text-white/42">
            {memory.metaLabel}
          </p>
        </div>
      </Link>

      {/* Photo — grows on tall/featured bento cells */}
      {interactive ? (
        <Link
          href={href}
          className={cn(
            "relative min-h-0 overflow-hidden bg-[#0c1610]",
            (bentoSize === "featured" || bentoSize === "tall") && "flex flex-1 flex-col",
          )}
        >
          <div className={cn("relative w-full", imageShell[bentoSize])}>
            {slides.length > 0 ? (
              <CardImageCarousel
                slides={slides}
                className="transition-transform duration-500 ease-out motion-reduce:transition-none group-hover:scale-[1.02]"
              />
            ) : (
              <div
                className="absolute inset-0 bg-gradient-to-br from-[#2d4a38] via-[#1b3022] to-[#0f1a14]"
                aria-hidden
              />
            )}
            {slides.length > 1 ? (
              <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1" aria-hidden>
                {slides.map((_, index) => (
                  <span
                    key={slides[index]!.id}
                    className={cn(
                      "h-1.5 w-1.5 rounded-full bg-white/35",
                      index === 0 && "w-3 bg-white/75",
                    )}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </Link>
      ) : (
        <div
          className={cn(
            "relative min-h-0 w-full overflow-hidden bg-[#0c1610]",
            (bentoSize === "featured" || bentoSize === "tall") && "flex flex-1 flex-col",
          )}
        >
          <div className={cn("relative w-full", imageShell[bentoSize])}>
          {slides.length > 0 ? (
            <CardImageCarousel slides={slides} />
          ) : (
            <div
              className="absolute inset-0 bg-gradient-to-br from-[#2d4a38] via-[#1b3022] to-[#0f1a14]"
              aria-hidden
            />
          )}
          </div>
        </div>
      )}

      {/* Action bar: like · comment · repost */}
      {interactive ? (
        <div className="flex shrink-0 items-center gap-0.5 border-t border-white/[0.06] px-1.5 py-1.5 sm:px-2">
          <button
            type="button"
            onClick={onToggleLike}
            disabled={likePending}
            aria-pressed={liked}
            aria-label={liked ? t.liked : t.like}
            className={cn(
              "inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-full px-2.5 text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-50",
              liked && "text-rose-300",
            )}
          >
            <Heart className={cn("h-5 w-5", liked && "fill-current")} aria-hidden />
            {likeCount > 0 ? (
              <span className="text-[11px] font-semibold tabular-nums">{likeCount}</span>
            ) : null}
          </button>
          <Link
            href={commentHref}
            className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-full px-2.5 text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white"
            aria-label={t.comment}
          >
            <MessageCircle className="h-5 w-5" aria-hidden />
            {memory.commentCount > 0 ? (
              <span className="text-[11px] font-semibold tabular-nums">{memory.commentCount}</span>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={onToggleRepost}
            disabled={repostPending}
            aria-pressed={reposted}
            aria-label={reposted ? t.reposted : t.repost}
            className={cn(
              "inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-full px-2.5 text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-50",
              reposted && "text-emerald-300",
            )}
          >
            <Repeat2 className="h-5 w-5" aria-hidden />
          </button>
          <span className="ml-auto pr-1.5 text-[10px] font-semibold tabular-nums text-white/40">
            {memory.rating}★
          </span>
        </div>
      ) : null}

      {/* Caption below actions */}
      {interactive ? (
        <Link
          href={href}
          className="block shrink-0 px-3.5 pb-4 pt-0.5 transition-colors hover:text-white/90 sm:px-4"
        >
          <p
            className={cn(
              "font-ticker font-bold leading-snug tracking-tight text-white",
              headlineCls[bentoSize],
              captionClamp[bentoSize],
            )}
          >
            {renderHeadline(memory)}
          </p>
          {memory.description.trim() ? (
            <p
              className={cn(
                "mt-1.5 font-sans text-[0.82rem] leading-relaxed text-white/58 sm:text-[0.85rem]",
                captionClamp[bentoSize],
              )}
            >
              {memory.description}
            </p>
          ) : null}
        </Link>
      ) : (
        <div className="shrink-0 px-3.5 pb-4 pt-0.5 sm:px-4">
          <p
            className={cn(
              "font-ticker font-bold leading-snug tracking-tight text-white",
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
