import Link from "next/link";
import type { CSSProperties } from "react";

import type { MemoryCardModel } from "./memory-types";

function formatMonthYear(d: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
  })
    .format(d)
    .toUpperCase()
    .replace(" ", ". ");
}

export function MemoryCard({
  memory,
  style,
}: {
  memory: MemoryCardModel;
  style?: CSSProperties;
}) {
  const m = memory.match;
  const score =
    m.score1 != null && m.score2 != null
      ? `${m.score1}–${m.score2}`
      : "vs";
  const headline = `${m.team1Name} ${score} ${m.team2Name}`;
  const imageUrl = memory.coverUrl;

  return (
    <Link
      href={`/memories/${memory.id}`}
      className="aiguille-fade-up group block break-inside-avoid mb-5 overflow-hidden bg-black/15 outline outline-1 outline-white/[0.08] transition-[outline-color] duration-500 hover:outline-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/50"
      style={style}
    >
      <div className="relative aspect-[3/4] min-h-[220px] overflow-hidden sm:aspect-[4/5]">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out motion-reduce:transition-none group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#2d4a38] via-[#1b3022] to-[#0f1a14]"
            aria-hidden
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 pt-16 md:p-5 md:pt-20">
          <p className="font-display text-2xl leading-[1.05] tracking-tight text-white md:text-3xl">
            {headline}
          </p>
          <p className="mt-2 font-ticker text-[10px] font-semibold uppercase tracking-[0.22em] text-white/65">
            {formatMonthYear(m.playAt)}
          </p>
          <p className="mt-3 font-sans text-sm leading-relaxed text-white/82 line-clamp-3 md:text-[0.9375rem]">
            {memory.description}
          </p>
          <p className="mt-3 font-sans text-[10px] uppercase tracking-[0.16em] text-white/45">
            {memory.rating}★ · @{memory.profileHandle}
          </p>
        </div>
      </div>
    </Link>
  );
}
