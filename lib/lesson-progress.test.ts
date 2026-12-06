import { describe, expect, it } from "vitest";
import {
  accuracy,
  completePart,
  emptyProgress,
  isFinished,
  progressKey,
  readProgress,
  recordAnswer,
  writeProgress,
} from "./lesson-progress";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe("lesson progress", () => {
  it("awards XP once per part", () => {
    const a = completePart(emptyProgress(0), "p1");
    expect(a.xp).toBe(10);
    const b = completePart(a, "p1");
    expect(b).toBe(a);
  });

  it("counts answers and accuracy", () => {
    let p = emptyProgress(0);
    expect(accuracy(p)).toBeNull();
    p = recordAnswer(p, true);
    p = recordAnswer(p, false);
    expect(p.xp).toBe(2);
    expect(accuracy(p)).toBe(50);
  });

  it("finishes only when every challenge is done", () => {
    const p = completePart(emptyProgress(0), "a");
    expect(isFinished(p, ["a", "b"])).toBe(false);
    expect(isFinished(completePart(p, "b"), ["a", "b"])).toBe(true);
    expect(isFinished(p, [])).toBe(false);
  });

  it("round-trips and rejects bad data", () => {
    const s = mem();
    writeProgress(s, "x", completePart(emptyProgress(5), "a"));
    expect(readProgress(s, "x")?.done).toEqual(["a"]);
    s.m.set(progressKey("x"), "{oops");
    expect(readProgress(s, "x")).toBeNull();
    s.m.set(progressKey("x"), JSON.stringify({ version: 1, done: [1] }));
    expect(readProgress(s, "x")).toBeNull();
  });
});
