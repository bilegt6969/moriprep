import { beforeEach, describe, expect, it } from "vitest";
import { rateLimit, resetRateLimits } from "./rate-limit";

describe("rateLimit", () => {
  beforeEach(() => resetRateLimits());

  it("allows up to the limit, then blocks until the window resets", () => {
    const t = 1_000_000;
    expect(rateLimit("k", 2, 60_000, t).ok).toBe(true);
    expect(rateLimit("k", 2, 60_000, t + 1).ok).toBe(true);
    const blocked = rateLimit("k", 2, 60_000, t + 2);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBe(60);
    expect(rateLimit("k", 2, 60_000, t + 60_000).ok).toBe(true);
  });

  it("counts keys separately", () => {
    expect(rateLimit("a", 1, 1000, 0).ok).toBe(true);
    expect(rateLimit("b", 1, 1000, 0).ok).toBe(true);
    expect(rateLimit("a", 1, 1000, 1).ok).toBe(false);
  });
});
