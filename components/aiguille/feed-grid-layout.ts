import type { BentoSize } from "./memory-types";

export type FeedGridBreakpoint = "lg" | "md" | "sm";

export type FeedGridLayoutItem = {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  static?: boolean;
  minW?: number;
  minH?: number;
};

type SlotSize = {
  w: number;
  h: number;
};

const BENTO_PATTERN: Array<{ span: string; size: BentoSize }> = [
  { span: "sm:col-span-2 sm:row-span-2", size: "featured" },
  { span: "sm:col-span-1 sm:row-span-1", size: "default" },
  { span: "sm:col-span-1 sm:row-span-2", size: "tall" },
  { span: "sm:col-span-2 sm:row-span-1", size: "wide" },
  { span: "sm:col-span-1 sm:row-span-1", size: "default" },
  { span: "sm:col-span-2 sm:row-span-1", size: "wide" },
  { span: "sm:col-span-1 sm:row-span-2", size: "tall" },
  { span: "sm:col-span-1 sm:row-span-1", size: "default" },
];

function layoutOffsetFromId(memoryId: string): number {
  let hash = 0;
  for (let i = 0; i < memoryId.length; i += 1) {
    hash = (hash * 31 + memoryId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % BENTO_PATTERN.length;
}

/** Stable bento slot per card — avoids long runs of identical default tiles. */
export function bentoLayout(
  index: number,
  memoryId?: string,
): { span: string; size: BentoSize } {
  const offset = memoryId ? layoutOffsetFromId(memoryId) : 0;
  return BENTO_PATTERN[(index + offset) % BENTO_PATTERN.length]!;
}

function slotSizeFor(kind: "cta" | "memory", size: BentoSize, cols: number): SlotSize {
  if (kind === "cta") {
    if (cols >= 3) return { w: 1, h: 1 };
    if (cols >= 2) return { w: 2, h: 1 };
    return { w: 1, h: 1 };
  }

  if (cols >= 3) {
    if (size === "featured") return { w: 2, h: 3 };
    if (size === "wide") return { w: 2, h: 2 };
    if (size === "tall") return { w: 1, h: 3 };
    return { w: 1, h: 2 };
  }

  if (cols >= 2) {
    if (size === "featured") return { w: 2, h: 3 };
    if (size === "wide") return { w: 2, h: 2 };
    if (size === "tall") return { w: 1, h: 3 };
    return { w: 1, h: 2 };
  }

  if (size === "featured") return { w: 1, h: 3 };
  if (size === "wide") return { w: 1, h: 2 };
  if (size === "tall") return { w: 1, h: 3 };
  return { w: 1, h: 2 };
}

function canPlace(
  occupied: Set<string>,
  cols: number,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  if (x + w > cols) return false;
  for (let yy = y; yy < y + h; yy += 1) {
    for (let xx = x; xx < x + w; xx += 1) {
      if (occupied.has(`${xx}:${yy}`)) return false;
    }
  }
  return true;
}

function markOccupied(
  occupied: Set<string>,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  for (let yy = y; yy < y + h; yy += 1) {
    for (let xx = x; xx < x + w; xx += 1) {
      occupied.add(`${xx}:${yy}`);
    }
  }
}

export function buildDefaultFeedLayout(
  items: Array<{ id: string; kind: "cta" | "memory"; size: BentoSize }>,
  cols: number,
): FeedGridLayoutItem[] {
  const occupied = new Set<string>();
  const layout: FeedGridLayoutItem[] = [];

  for (const item of items) {
    const slot = slotSizeFor(item.kind, item.size, cols);

    let placed = false;
    for (let y = 0; !placed && y < 200; y += 1) {
      for (let x = 0; x <= cols - slot.w; x += 1) {
        if (!canPlace(occupied, cols, x, y, slot.w, slot.h)) continue;
        markOccupied(occupied, x, y, slot.w, slot.h);
        layout.push({
          i: item.id,
          x,
          y,
          w: slot.w,
          h: slot.h,
          static: item.kind === "cta",
          minW: 1,
          minH: 1,
        });
        placed = true;
        break;
      }
    }
  }

  return layout;
}

export function layoutItemToBentoSize(item: Pick<FeedGridLayoutItem, "w" | "h">): BentoSize {
  if (item.w >= 2 && item.h >= 3) return "featured";
  if (item.h >= 3) return "tall";
  if (item.w >= 2) return "wide";
  return "default";
}
