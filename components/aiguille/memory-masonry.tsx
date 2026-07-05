import { CtaMemoryCard } from "./cta-card";
import { bentoLayout } from "./feed-grid-layout";
import { MemoryCard } from "./memory-card";
import type { MemoryCardModel } from "./memory-types";

/**
 * Pinterest-style masonry using CSS multi-column layout: every card sizes
 * itself naturally (its photo keeps its own aspect ratio), so nothing ever
 * overflows or gets clipped by a fixed grid track.
 */
export function MemoryMasonry({
  memories,
  showCta = true,
}: {
  memories: MemoryCardModel[];
  showCta?: boolean;
}) {
  return (
    <div className="columns-1 gap-4 sm:columns-2 sm:gap-5 lg:columns-3 lg:gap-6">
      {showCta ? (
        <div className="mb-4 break-inside-avoid sm:mb-5 lg:mb-6">
          <CtaMemoryCard />
        </div>
      ) : null}
      {memories.map((m, i) => {
        const { size } = bentoLayout(i, m.id);
        return (
          <div key={m.id} className="mb-4 break-inside-avoid sm:mb-5 lg:mb-6">
            <MemoryCard
              memory={m}
              bentoSize={size}
              style={{ animationDelay: `${Math.min(i * 45, 720)}ms` }}
              imageSizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          </div>
        );
      })}
    </div>
  );
}
