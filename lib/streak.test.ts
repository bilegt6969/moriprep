import { describe, expect, it } from "vitest";
import { computeLongestStreak, computeStreak, sortByNewest } from "./streak";

const now = new Date(2026, 11, 6, 15, 0, 0);
const day = (offset: number, hour = 10) =>
  new Date(2026, 11, 6 - offset, hour).toISOString();

describe("computeStreak", () => {
  it("is zero with no answers", () => {
    expect(computeStreak([], now)).toBe(0);
  });

  it("does not depend on the order answers arrive in", () => {
    const stamps = [day(2), day(0), day(1), day(0, 8)];
    expect(computeStreak(stamps, now)).toBe(3);
    expect(computeStreak([...stamps].reverse(), now)).toBe(3);
  });

  it("keeps yesterday's streak alive before today's first answer", () => {
    expect(computeStreak([day(1), day(2)], now)).toBe(2);
  });

  it("breaks on a missed day", () => {
    expect(computeStreak([day(0), day(2), day(3)], now)).toBe(1);
    expect(computeStreak([day(2), day(3)], now)).toBe(0);
  });

  it("accepts Firestore-style timestamps and skips bad values", () => {
    const secs = { seconds: Math.floor(new Date(day(0)).getTime() / 1000) };
    expect(computeStreak([secs, "not a date", null, day(1)], now)).toBe(2);
  });
});

describe("computeLongestStreak", () => {
  it("finds the longest run, not the latest one", () => {
    expect(computeLongestStreak([day(0), day(5), day(6), day(7), day(7)])).toBe(3);
  });
  it("is zero without answers", () => {
    expect(computeLongestStreak([])).toBe(0);
  });
});

describe("sortByNewest", () => {
  it("puts the newest first and undated last", () => {
    const rows = [
      { id: "a", t: day(2) },
      { id: "b", t: undefined },
      { id: "c", t: day(0) },
    ];
    expect(sortByNewest(rows, (r) => r.t).map((r) => r.id)).toEqual([
      "c",
      "a",
      "b",
    ]);
  });
});
