import { describe, expect, it } from "vitest";
import { attemptMs, formatMs, summarizeDays, summarizeDomains, type ProgressRecord } from "./progress-stats";

const NOW = new Date(2026, 11, 24, 12);
const ago = (days: number) => new Date(NOW.getTime() - days * 864e5).toISOString();
const rec = (days: number, isCorrect: boolean, extra: Partial<ProgressRecord> = {}): ProgressRecord => ({
  domain: "Algebra",
  skill: "Linear functions",
  attempts: [{ isCorrect, timeSpent: 60, attemptedAt: ago(days) }],
  ...extra,
});
const find = (records: ProgressRecord[], domain: string) =>
  summarizeDomains(records, NOW).find((d) => d.domain === domain)!;

describe("summarizeDomains", () => {
  it("always returns the eight official domains, untouched ones as null", () => {
    const all = summarizeDomains([], NOW);
    expect(all).toHaveLength(8);
    expect(all.every((d) => d.accuracy === null && d.answered === 0 && d.change === null)).toBe(true);
  });

  it("scores the latest attempt at each question", () => {
    const retried = rec(1, false);
    retried.attempts!.push({ isCorrect: true, timeSpent: 90, attemptedAt: ago(0.5) });
    const d = find([retried, rec(1, false)], "Algebra");
    expect(d.answered).toBe(2);
    expect(d.accuracy).toBe(50);
    expect(d.avgMs).toBe(75_000);
  });

  it("measures the weekly change from real answers", () => {
    const records = [
      ...[true, true, true, true, false].map((ok) => rec(2, ok)),
      ...[true, true, false, false, false].map((ok) => rec(9, ok)),
    ];
    expect(find(records, "Algebra").change).toBe(40);
  });

  it("says nothing about change when either week is thin", () => {
    const records = [...Array(20)].map(() => rec(2, true)).concat([rec(9, false), rec(9, false)]);
    expect(find(records, "Algebra").change).toBeNull();
  });

  it("matches old and official names, and fills a missing domain from the skill", () => {
    const d = find(
      [
        rec(1, true, { domain: "Standard English Conventions", skill: "Form, Structure, and Sense" }),
        rec(1, true, { domain: undefined, skill: "Boundaries" }),
      ],
      "Standard English Convention",
    );
    expect(d.answered).toBe(2);
    expect(d.skills.map((s) => s.answered)).toEqual([1, 1]);
  });

  it("ignores records with no attempts or no known domain", () => {
    const all = summarizeDomains([{ domain: "Algebra", attempts: [] }, rec(1, true, { domain: "Mystery", skill: "?" })], NOW);
    expect(all.every((d) => d.answered === 0)).toBe(true);
  });
});

describe("time and days", () => {
  it("reads both seconds and milliseconds", () => {
    expect(attemptMs(75)).toBe(75_000);
    expect(attemptMs(75_000)).toBe(75_000);
    expect(attemptMs(0)).toBeNull();
    expect(formatMs(64_400)).toBe("1m 4s");
    expect(formatMs(null)).toBeNull();
  });

  it("buckets attempts by local day, ending today", () => {
    const days = summarizeDays([rec(0, true), rec(0, false), rec(3, true), rec(40, true)], 7, NOW);
    expect(days.map((d) => d.count)).toEqual([0, 0, 0, 1, 0, 0, 2]);
    expect(days[6].right).toBe(1);
  });
});
