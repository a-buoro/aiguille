const RATING_MIN = 0.5;
const RATING_MAX = 5;
const DESC_MIN = 1;
const DESC_MAX = 20_000;

export function parseRating(raw: unknown): { ok: true; value: number } | { ok: false } {
  const n = typeof raw === "string" ? Number.parseFloat(raw) : Number(raw);
  if (!Number.isFinite(n) || n < RATING_MIN || n > RATING_MAX) {
    return { ok: false };
  }
  const doubled = Math.round(n * 2);
  if (Math.abs(n * 2 - doubled) > 1e-9) {
    return { ok: false };
  }
  return { ok: true, value: doubled / 2 };
}

export function parseDescription(raw: unknown): { ok: true; value: string } | { ok: false } {
  if (typeof raw !== "string") return { ok: false };
  const s = raw.trim();
  if (s.length < DESC_MIN || s.length > DESC_MAX) return { ok: false };
  return { ok: true, value: s };
}

export const memoryFieldLimits = {
  ratingMin: RATING_MIN,
  ratingMax: RATING_MAX,
  descMax: DESC_MAX,
};
