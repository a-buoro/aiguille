import Link from "next/link";
import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

import { CardImageCarousel } from "./card-image-carousel";
import type { BentoSize, MemoryCardModel } from "./memory-types";

function formatMonthYear(d: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
  })
    .format(d)
    .toUpperCase()
    .replace(" ", ". ");
}

const innerShell: Record<BentoSize, string> = {
  featured:
    "min-h-[260px] h-full sm:min-h-[min(100%,320px)] lg:min-h-0 lg:aspect-auto lg:min-h-[300px]",
  wide: "min-h-[200px] sm:aspect-[16/10] sm:min-h-[200px]",
  tall: "min-h-[280px] h-full sm:min-h-[min(100%,360px)] lg:min-h-0 lg:aspect-auto lg:min-h-[340px]",
  default: "min-h-[220px] sm:aspect-[3/4] sm:min-h-[240px]",
};

const headlineCls: Record<BentoSize, string> = {
  featured: "text-2xl md:text-3xl lg:text-4xl",
  wide: "text-xl md:text-2xl line-clamp-2",
  tall: "text-xl md:text-2xl lg:text-3xl",
  default: "text-xl md:text-2xl",
};

const bodyCls: Record<BentoSize, string> = {
  featured: "line-clamp-4 md:line-clamp-5",
  wide: "line-clamp-2 md:line-clamp-3",
  tall: "line-clamp-4",
  default: "line-clamp-3",
};

export function MemoryCard({
  memory,
  style,
  className,
  bentoSize = "default",
}: {
  memory: MemoryCardModel;
  style?: CSSProperties;
  className?: string;
  bentoSize?: BentoSize;
}) {
  const m = memory.match;
  const score =
    m.score1 != null && m.score2 != null
      ? `${m.score1}–${m.score2}`
      : "vs";
  const headline = `${m.team1Name} ${score} ${m.team2Name}`;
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
        sizes: "(max-width: 768px) 100vw, 33vw",
        alt: item.caption ?? "",
      });
    }

  return (
    <Link
      href={`/memories/${memory.id}`}
      className={cn(
        "aiguille-fade-up group flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-black/15 outline outline-1 outline-white/[0.08] transition-[outline-color,transform] duration-500 hover:outline-white/20 hover:shadow-lg hover:shadow-black/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/50 motion-reduce:transition-none md:rounded-3xl",
        className,
      )}
      style={style}
    >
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
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 p-4 pt-14 md:p-5 md:pt-16",
            bentoSize === "wide" && "pt-10 md:pt-12",
          )}
        >
          <p
            className={cn(
              "font-display font-semibold leading-[1.05] tracking-tight text-white",
              headlineCls[bentoSize],
            )}
          >
            {headline}
          </p>
          <p className="mt-1.5 font-ticker text-[9px] font-semibold uppercase tracking-[0.2em] text-white/65 md:text-[10px]">
            {formatMonthYear(m.playAt)}
          </p>
          <p
            className={cn(
              "mt-2 font-sans text-sm leading-relaxed text-white/82 md:text-[0.9375rem]",
              bodyCls[bentoSize],
            )}
          >
            {memory.description}
          </p>
          <p className="mt-2.5 font-sans text-[10px] uppercase tracking-[0.16em] text-white/45">
            {memory.rating}★ · @{memory.profileHandle}
          </p>
        </div>
      </div>
    </Link>
  );
}
