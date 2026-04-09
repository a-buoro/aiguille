const SLOGAN = "The greatest victory, forever";

const SEGMENT_COUNT = 10;

function TickerSegments() {
  return (
    <>
      {Array.from({ length: SEGMENT_COUNT }).map((_, i) => (
        <span
          key={i}
          className="flex shrink-0 items-center pr-[clamp(3.25rem,12vw,8rem)] gap-[clamp(1.5rem,5vw,3.5rem)]"
        >
          <span className="whitespace-nowrap">{SLOGAN}</span>
          <span className="text-black/25 font-bold" aria-hidden>
            ·
          </span>
        </span>
      ))}
    </>
  );
}

export function GamedayTicker() {
  return (
    <div className="border-b border-black/10 bg-white text-black overflow-hidden">
      <div
        className="flex w-max flex-nowrap aiguille-ticker__track font-ticker text-[clamp(0.8rem,calc(0.2rem+1.35vw),1.08rem)] font-bold uppercase tracking-[0.07em] py-2 md:py-2.5"
        aria-label={SLOGAN}
      >
        <span className="flex shrink-0">
          <TickerSegments />
        </span>
        <span className="flex shrink-0" aria-hidden>
          <TickerSegments />
        </span>
      </div>
    </div>
  );
}
