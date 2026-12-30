import { describe, expect, it } from "vitest";
import { splitPowers } from "./math-format";
import { CSCA_MATH_1, TRY_TEST, cleanAnswers, getMockTest, gradeMock, toPublicMock } from "./tests";
import type { MockAnswers } from "./types";

describe.each([
  [CSCA_MATH_1, 48],
  [TRY_TEST, 5],
])("%s", (id, count) => {
  const test = getMockTest(id)!;

  it("is complete, numbered in order", () => {
    expect(test.questions.map((q) => q.number)).toEqual(Array.from({ length: count }, (_, i) => i + 1));
    for (const q of test.questions) {
      expect(new Set(Object.values(q.choices)).size, `q${q.number}`).toBe(4);
      expect(["A", "B", "C", "D"]).toContain(q.correct);
    }
  });

  it("never sends the answers before the test is handed in", () => {
    const text = JSON.stringify(toPublicMock(test));
    expect(text).not.toMatch(/"correct"/);
  });

  it("scores full marks, none, and by group", () => {
    const right = Object.fromEntries(test.questions.map((q) => [q.number, q.correct])) as MockAnswers;
    const full = gradeMock(test, right);
    expect(full.score).toBe(count);
    expect(full.groups.reduce((n, g) => n + g.total, 0)).toBe(count);
    expect(gradeMock(test, {}).score).toBe(0);
  });
});

describe("mock helpers", () => {
  it("drops answers that are not A-D or not in the test", () => {
    const test = getMockTest(TRY_TEST)!;
    expect(cleanAnswers(test, { 1: "A", 2: "E", 3: 4, 99: "B" })).toEqual({ 1: "A" });
    expect(cleanAnswers(test, null)).toEqual({});
  });
  it("refuses unknown and inherited test ids", () => {
    expect(getMockTest("nope")).toBeNull();
    expect(getMockTest("constructor")).toBeNull();
  });
  it("raises powers", () => {
    expect(splitPowers("4^x = 8^(x − 1)")).toEqual([
      { text: "4", sup: false },
      { text: "x", sup: true },
      { text: " = 8", sup: false },
      { text: "x − 1", sup: true },
    ]);
  });
});
