"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { CardImageCarousel } from "./card-image-carousel";
import type { BentoSize, MemoryCardModel } from "./memory-types";

const innerShell: Record<BentoSize, string> = {
  featured:
    "min-h-[240px] h-full sm:min-h-[min(100%,320px)] lg:min-h-0 lg:aspect-auto lg:min-h-[300px]",
  wide: "min-h-[190px] sm:aspect-[16/10] sm:min-h-[200px]",
  tall: "min-h-[250px] h-full sm:min-h-[min(100%,360px)] lg:min-h-0 lg:aspect-auto lg:min-h-[340px]",
  default: "min-h-[205px] sm:aspect-[3/4] sm:min-h-[240px]",
};

const headlineCls: Record<BentoSize, string> = {
  featured: "text-[1.35rem] sm:text-[1.55rem] md:text-[1.95rem] lg:text-[2.35rem]",
  wide: "text-[1rem] sm:text-[1.08rem] md:text-[1.3rem] lg:text-[1.55rem] line-clamp-2",
  tall: "text-[0.98rem] sm:text-[1rem] md:text-[1.2rem] lg:text-[1.45rem] line-clamp-3",
  default: "text-[0.94rem] sm:text-[0.96rem] md:text-[1.08rem] line-clamp-3",
};

const bodyCls: Record<BentoSize, string> = {
  featured: "line-clamp-3 md:line-clamp-4",
  wide: "line-clamp-2 md:line-clamp-3",
  tall: "line-clamp-2",
  default: "line-clamp-2",
};

const contentShellCls: Record<BentoSize, string> = {
  featured: "p-3.5 pt-16 sm:p-4 sm:pt-20 md:p-5 md:pt-24 lg:p-6 lg:pt-28",
  wide: "p-3.5 pt-12 sm:p-4 sm:pt-14 md:p-5 md:pt-16",
  tall: "p-3.5 pt-14 sm:p-4 sm:pt-18 md:p-5 md:pt-20",
  default: "p-3.5 pt-12 sm:pt-14 md:p-4 md:pt-16",
};

const metaCls: Record<BentoSize, string> = {
  featured: "mt-1 text-[8px] md:text-[9px]",
  wide: "mt-1 text-[8px] md:text-[9px]",
  tall: "mt-1 text-[8px] md:text-[9px]",
  default: "mt-1 text-[8px]",
};

const bodyTextCls: Record<BentoSize, string> = {
  featured: "mt-1.5 text-[0.82rem] md:text-[0.88rem]",
  wide: "mt-1.5 text-[0.8rem] md:text-[0.85rem]",
  tall: "mt-1.5 text-[0.78rem] md:text-[0.83rem]",
  default: "mt-1.5 text-[0.76rem] md:text-[0.8rem]",
};

const footerCls: Record<BentoSize, string> = {
  featured: "mt-2 text-[9px]",
  wide: "mt-2 text-[9px]",
  tall: "mt-1.5 text-[9px]",
  default: "mt-1.5 text-[8px]",
};

function renderHeadline(memory: MemoryCardModel): ReactNode {
  if (memory.category === "GAMEDAY" && memory.match) {
    const { team1Name, team2Name, score1, score2 } = memory.match;
    if (score1 != null && score2 != null) {
      return (
        <>
          {team1Name} <span className="tabular-nums">{score1}</span>
          <span className="mx-[0.18em] align-[0.05em] text-[0.68em] text-white/80">
            –
          </span>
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
  imageSizes = "(max-width: 768px) 100vw, 33vw",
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
  const href =
    memory.lang === "fr" ? `/memories/${memory.id}?lang=fr` : `/memories/${memory.id}`;
  const commentHref = `${href}#memory-comments`;
  const commentLabel = memory.lang === "fr" ? "Commenter" : "Comment";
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

  const shellClassName = cn(
    "aiguille-fade-up group flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-black/15 outline outline-1 outline-white/[0.08] transition-[outline-color,transform] duration-500 hover:outline-white/20 hover:shadow-lg hover:shadow-black/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/50 motion-reduce:transition-none md:rounded-3xl",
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

  const content = (
    <>
      <div className={cn("relative flex-1 overflow-hidden", innerShell[bentoSize])}>
        {slides.length > 0 ? (
          <CardImageCarousel
            slides={slides}
            className="transition-transform duration-700 ease-out motion-reduce:transition-none group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#2d4a38] via-[#1b3022] to-[#0f1a14]"
            aria-hidden
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/12 to-transparent" />
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 overflow-hidden",
            contentShellCls[bentoSize],
          )}
        >
          <p
            className={cn(
              "max-w-full text-balance font-ticker font-bold leading-[0.95] tracking-tight text-white/92",
              headlineCls[bentoSize],
            )}
          >
            {renderHeadline(memory)}
          </p>
          <p
            className={cn(
              "font-ticker font-semibold uppercase tracking-[0.2em] text-white/50",
              metaCls[bentoSize],
            )}
          >
            {memory.metaLabel}
          </p>
          <p
            className={cn(
              "font-sans leading-relaxed text-white/66",
              bodyTextCls[bentoSize],
              bodyCls[bentoSize],
            )}
          >
            {memory.description}
          </p>
          <p
            className={cn(
              "font-sans uppercase tracking-[0.16em] text-white/36",
              footerCls[bentoSize],
            )}
          >
            {memory.rating}★ · @{memory.profileHandle}
          </p>
        </div>
      </div>
    </>
  );

  if (!interactive) {
    return (
      <div ref={cardRef} className={shellClassName} style={style}>
        {content}
      </div>
    );
  }

  return (
    <div ref={cardRef} className={shellClassName} style={style}>
      <Link href={href} className="block min-h-0 flex-1">
        {content}
      </Link>
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] px-3 py-2.5">
        <Link
          href={commentHref}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/58 transition-colors hover:border-white/16 hover:bg-white/[0.06] hover:text-white"
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden />
          <span>{commentLabel}</span>
        </Link>
        <span className="text-[10px] tabular-nums text-white/38">{memory.commentCount}</span>
      </div>
    </div>
  );
}
