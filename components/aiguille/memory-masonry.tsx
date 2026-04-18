import { CtaMemoryCard } from "./cta-card";
import { MemoryCard } from "./memory-card";
import type { BentoSize, MemoryCardModel } from "./memory-types";

/** Repeating bento rhythm for the feed (after optional CTA). */
function bentoLayout(index: number): { span: string; size: BentoSize } {
  const mod = index % 8;
  switch (mod) {
    case 0:
      return { span: "sm:col-span-2 sm:row-span-2", size: "featured" };
    case 1:
    case 2:
    case 5:
    case 6:
      return { span: "sm:col-span-1 sm:row-span-1", size: "default" };
    case 3:
      return { span: "sm:col-span-2 sm:row-span-1", size: "wide" };
    case 4:
      return { span: "sm:col-span-1 sm:row-span-2", size: "tall" };
    default:
      return { span: "sm:col-span-2 sm:row-span-1", size: "wide" };
  }
}

export function MemoryMasonry({
  memories,
  showCta = true,
}: {
  memories: MemoryCardModel[];
  showCta?: boolean;
}) {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:auto-rows-[minmax(160px,auto)] sm:gap-5 lg:grid-cols-4 lg:gap-6"
      style={{ gridAutoFlow: "dense" }}
    >
      {showCta ? (
        <CtaMemoryCard className="col-span-full sm:col-span-1 sm:row-span-1" />
      ) : null}
      {memories.map((m, i) => {
        const { span, size } = bentoLayout(i);
        return (
          <MemoryCard
            key={m.id}
            memory={m}
            bentoSize={size}
            className={`col-span-full ${span}`}
            style={{ animationDelay: `${Math.min(i * 45, 720)}ms` }}
          />
        );
      })}
    </div>
  );
}
