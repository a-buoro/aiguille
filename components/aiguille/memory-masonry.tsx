import { CtaMemoryCard } from "./cta-card";
import { MemoryCard } from "./memory-card";
import type { MemoryCardModel } from "./memory-types";

export function MemoryMasonry({
  memories,
  showCta = true,
}: {
  memories: MemoryCardModel[];
  showCta?: boolean;
}) {
  return (
    <div className="columns-1 gap-5 sm:columns-2 sm:gap-6 lg:columns-3 lg:gap-7 xl:gap-8">
      {showCta ? <CtaMemoryCard /> : null}
      {memories.map((m, i) => (
        <MemoryCard
          key={m.id}
          memory={m}
          style={{ animationDelay: `${Math.min(i * 45, 720)}ms` }}
        />
      ))}
    </div>
  );
}
