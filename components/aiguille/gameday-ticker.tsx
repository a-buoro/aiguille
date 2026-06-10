"use client";

import { useSearchParams } from "next/navigation";

const SEGMENT_COUNT = 10;

function TickerSegments({ slogan }: { slogan: string }) {
  return (
    <>
      {Array.from({ length: SEGMENT_COUNT }).map((_, i) => (
        <span
          key={i}
          className="flex shrink-0 items-center pr-[clamp(3.25rem,12vw,8rem)] gap-[clamp(1.5rem,5vw,3.5rem)]"
        >
          <span className="whitespace-nowrap">{slogan}</span>
          <span className="text-black/25 font-bold" aria-hidden>
            ·
          </span>
        </span>
      ))}
    </>
  );
}

export function GamedayTicker() {
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";
  const slogan =
    lang === "fr"
      ? "Les plus grandes victoires, pour toujours"
      : "The greatest victories, forever";

  return (
    <div className="hidden md:block sticky top-0 z-40 shrink-0 overflow-hidden border-b border-black/10 bg-white text-black">
      <div
        className="flex w-max flex-nowrap aiguille-ticker__track font-ticker text-[clamp(0.8rem,calc(0.2rem+1.35vw),1.08rem)] font-bold uppercase tracking-[0.07em] py-2 md:py-2.5"
        aria-label={slogan}
      >
        <span className="flex shrink-0">
          <TickerSegments slogan={slogan} />
        </span>
        <span className="flex shrink-0" aria-hidden>
          <TickerSegments slogan={slogan} />
        </span>
      </div>
    </div>
  );
}
