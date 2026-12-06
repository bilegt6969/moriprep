import { beforeEach, describe, expect, it } from "vitest";
import {
  clearDraft,
  latestAttempts,
  loadDraft,
  loadIeltsAttempts,
  saveDraft,
  saveIeltsAttempt,
  secondsLeft,
  type IeltsAttempt,
} from "./attempts";

const attempt = (id: string, testId: string, date: string): IeltsAttempt => ({
  id,
  testId,
  module: "reading",
  volume: 1,
  testNo: 1,
  title: "T",
  date,
  durationSec: 60,
  responses: {},
  score: 1,
  total: 2,
});

beforeEach(() => {
  window.localStorage.clear?.();
  // The shared setup mocks localStorage with a plain store object.
  const ls = window.localStorage as unknown as {
    store?: Record<string, string>;
  };
  if (ls.store) ls.store = {};
});

describe("IELTS attempts", () => {
  it("saves per user, newest first, replacing the same id", () => {
    saveIeltsAttempt(attempt("a", "t1", "2026-01-01T00:00:00Z"), "u1");
    saveIeltsAttempt(attempt("b", "t1", "2026-02-01T00:00:00Z"), "u1");
    saveIeltsAttempt(
      { ...attempt("a", "t1", "2026-01-01T00:00:00Z"), score: 2 },
      "u1",
    );
    const list = loadIeltsAttempts("u1");
    expect(list.map((a) => a.id)).toEqual(["b", "a"]);
    expect(list[1].score).toBe(2);
    expect(loadIeltsAttempts("u2")).toEqual([]);
  });

  it("finds the latest attempt per test", () => {
    const map = latestAttempts([
      attempt("a", "t1", "2026-01-01T00:00:00Z"),
      attempt("b", "t1", "2026-03-01T00:00:00Z"),
      attempt("c", "t2", "2026-02-01T00:00:00Z"),
    ]);
    expect(map.get("t1")?.id).toBe("b");
    expect(map.get("t2")?.id).toBe("c");
  });

  it("round-trips and clears a draft", () => {
    saveDraft(
      { testId: "t1", startedAt: 5, responses: { "1": "x" }, essays: {} },
      "u1",
    );
    expect(loadDraft("t1", "u1")?.responses).toEqual({ "1": "x" });
    expect(loadDraft("t1", "u2")).toBeNull();
    clearDraft("t1", "u1");
    expect(loadDraft("t1", "u1")).toBeNull();
  });

  it("counts the timer down and stops at zero", () => {
    expect(secondsLeft(0, 1, 30_000)).toBe(30);
    expect(secondsLeft(0, 1, 90_000)).toBe(0);
  });
});
