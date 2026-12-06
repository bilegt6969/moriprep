import { describe, expect, it } from "vitest";
import {
  DAILY_STORAGE_KEY,
  dayKey,
  firstUnanswered,
  readDailySession,
  writeDailySession,
  type SavedDailySession,
} from "./daily-session";

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    map,
  };
}

const session = (day: string): SavedDailySession => ({
  version: 1,
  day,
  items: [
    { section: "Math", id: "m1" },
    { section: "Reading & Writing", id: "r1" },
  ],
  results: { "Math:m1": { answer: "A", isCorrect: true, timeMs: 1000 } },
  index: 1,
  startedAt: 1,
});

describe("daily session storage", () => {
  it("formats local day keys", () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("round-trips today's session", () => {
    const s = memoryStorage();
    writeDailySession(s, session("2026-12-06"));
    expect(readDailySession(s, "2026-12-06")?.index).toBe(1);
  });

  it("ignores a session from another day", () => {
    const s = memoryStorage();
    writeDailySession(s, session("2026-12-05"));
    expect(readDailySession(s, "2026-12-06")).toBeNull();
  });

  it("ignores corrupt or foreign data", () => {
    const s = memoryStorage();
    s.map.set(DAILY_STORAGE_KEY, "{not json");
    expect(readDailySession(s, "2026-12-06")).toBeNull();
    s.map.set(DAILY_STORAGE_KEY, JSON.stringify({ version: 2 }));
    expect(readDailySession(s, "2026-12-06")).toBeNull();
  });

  it("finds the first unanswered question", () => {
    const s = session("2026-12-06");
    expect(firstUnanswered(s.items, s.results)).toBe(1);
    expect(
      firstUnanswered(s.items, {
        ...s.results,
        "Reading & Writing:r1": { answer: "B", isCorrect: false, timeMs: 1 },
      }),
    ).toBe(2);
  });

  it("keeps custom mixes apart by key and tag", () => {
    const s = memoryStorage();
    writeDailySession(s, { ...session("2026-12-06"), tag: "a" }, "custom");
    expect(readDailySession(s, "2026-12-06")).toBeNull();
    expect(readDailySession(s, "2026-12-06", "custom", "a")?.tag).toBe("a");
    expect(readDailySession(s, "2026-12-06", "custom", "b")).toBeNull();
  });
});
