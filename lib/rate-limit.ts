import { NextResponse } from "next/server";

/**
 * Lightweight in-memory fixed-window rate limiter.
 *
 * NOTE: state lives in the instance memory, so on serverless/multi-instance
 * deployments each instance keeps its own counters. This is a pragmatic first
 * line of defence against bursts/abuse; for strict global limits move this to
 * a shared store (e.g. Upstash Redis / Vercel KV) behind the same interface.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
let lastSweep = 0;

function sweep(now: number) {
  // Amortised cleanup so the map doesn't grow unbounded.
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  limit: number;
  retryAfterSeconds: number;
};

export function rateLimit(options: {
  key: string;
  limit: number;
  windowMs: number;
}): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const existing = buckets.get(options.key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(options.key, { count: 1, resetAt: now + options.windowMs });
    return {
      ok: true,
      remaining: options.limit - 1,
      limit: options.limit,
      retryAfterSeconds: Math.ceil(options.windowMs / 1000),
    };
  }

  existing.count += 1;
  const ok = existing.count <= options.limit;
  return {
    ok,
    remaining: Math.max(0, options.limit - existing.count),
    limit: options.limit,
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

export function rateLimitResponse(result: RateLimitResult): NextResponse {
  return NextResponse.json(
    { error: "rate_limited" },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": String(result.remaining),
      },
    },
  );
}

/**
 * Convenience wrapper: builds a scoped key and returns a 429 response when the
 * caller is over budget, otherwise null.
 */
export function enforceRateLimit(options: {
  req: Request;
  scope: string;
  identifier?: string | null;
  limit: number;
  windowMs: number;
}): NextResponse | null {
  const id = options.identifier?.trim() || getClientIp(options.req);
  const result = rateLimit({
    key: `${options.scope}:${id}`,
    limit: options.limit,
    windowMs: options.windowMs,
  });
  return result.ok ? null : rateLimitResponse(result);
}
