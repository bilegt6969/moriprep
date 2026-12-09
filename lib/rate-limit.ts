/**
 * Small fixed-window rate limiter kept in server memory.
 *
 * Best effort: each server instance counts on its own, so on serverless
 * hosting the real ceiling is `limit` x the number of warm instances. That is
 * still enough to stop a script from hammering a route; use a shared store
 * (e.g. Upstash Redis) if a hard global limit is ever needed.
 */

type Window = { start: number; count: number };

const buckets = new Map<string, Window>();
const MAX_KEYS = 10_000;

export interface RateLimitResult {
  ok: boolean;
  /** Seconds until the window resets (for a Retry-After header). */
  retryAfter: number;
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitResult {
  const current = buckets.get(key);
  if (!current || now - current.start >= windowMs) {
    if (buckets.size >= MAX_KEYS) {
      // Drop expired windows first; if still full, start over.
      for (const [k, w] of buckets) {
        if (now - w.start >= windowMs) buckets.delete(k);
      }
      if (buckets.size >= MAX_KEYS) buckets.clear();
    }
    buckets.set(key, { start: now, count: 1 });
    return { ok: true, retryAfter: 0 };
  }

  current.count += 1;
  const retryAfter = Math.ceil((current.start + windowMs - now) / 1000);
  return { ok: current.count <= limit, retryAfter };
}

/** For tests. */
export function resetRateLimits(): void {
  buckets.clear();
}
