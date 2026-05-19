import { CtaMemoryCard } from "./cta-card";
import { bentoLayout } from "./feed-grid-layout";
import { MemoryCard } from "./memory-card";
import type { BentoSize, MemoryCardModel } from "./memory-types";

export function MemoryMasonry({
  memories,
  showCta = true,
}: {
  memories: MemoryCardModel[];
  showCta?: boolean;
}) {
  return (
    <div
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:auto-rows-[minmax(160px,auto)] sm:gap-5 lg:grid-cols-3 lg:gap-6"
      style={{ gridAutoFlow: "dense" }}
    >
      {showCta ? (
        <CtaMemoryCard className="col-span-full sm:col-span-1 sm:row-span-1" />
      ) : null}
      {memories.map((m, i) => {
        const { span, size } = bentoLayout(i, m.id);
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
