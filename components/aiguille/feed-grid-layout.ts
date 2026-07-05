import type { BentoSize } from "./memory-types";

/**
 * Pinterest-style masonry: cards live in CSS columns, each sized to its own
 * natural height. There is no row/column spanning — visual variety instead
 * comes from varying the photo aspect ratio per card (see PHOTO_RATIO below).
 */
const SIZE_PATTERN: BentoSize[] = [
  "featured",
  "default",
  "tall",
  "wide",
  "default",
  "tall",
  "wide",
  "default",
];

function layoutOffsetFromId(memoryId: string): number {
  let hash = 0;
  for (let i = 0; i < memoryId.length; i += 1) {
    hash = (hash * 31 + memoryId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % SIZE_PATTERN.length;
}

/** Stable pseudo-random bento size per card — avoids long runs of identical tiles. */
export function bentoLayout(index: number, memoryId?: string): { size: BentoSize } {
  const offset = memoryId ? layoutOffsetFromId(memoryId) : 0;
  return { size: SIZE_PATTERN[(index + offset) % SIZE_PATTERN.length]! };
}
