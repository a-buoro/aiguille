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

export function bentoLayout(index: number): { span: string; size: BentoSize } {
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
