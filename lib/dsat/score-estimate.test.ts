import { describe, expect, it } from "vitest";
import {
  MIN_ANSWERS_FOR_ESTIMATE,
  estimateScore,
  estimateSection,
  weeklyEstimates,
  type ScoredResponse,
} from "./score-estimate";

const make = (
  n: number,
  correctRate: number,
  section: ScoredResponse["section"] = "Math",
  difficulty: ScoredResponse["difficulty"] = "Medium",
  answeredAt = new Date("2026-12-01T10:00:00"),
): ScoredResponse[] =>
  Array.from({ length: n }, (_, i) => ({
    questionId: `${section}-${difficulty}-${i}`,
    section,
    difficulty,
    isCorrect: i < Math.round(n * correctRate),
    answeredAt,
  }));

describe("score estimate", () => {
  it("needs enough answers", () => {
    expect(estimateSection(make(MIN_ANSWERS_FOR_ESTIMATE - 1, 0.5))).toBeNull();
  });

  it("scores higher for better accuracy and stays in range", () => {
    const low = estimateSection(make(40, 0.3))!;
    const high = estimateSection(make(40, 0.9))!;
    expect(high.score).toBeGreaterThan(low.score);
    for (const e of [low, high]) {
      expect(e.score % 10).toBe(0);
      expect(e.low).toBeLessThanOrEqual(e.score);
      expect(e.high).toBeGreaterThanOrEqual(e.score);
      expect(e.low).toBeGreaterThanOrEqual(200);
      expect(e.high).toBeLessThanOrEqual(800);
    }
  });

  it("does not break with hundreds of answers (no underflow)", () => {
    const e = estimateSection(make(600, 0.7, "Math", "Hard"))!;
    expect(Number.isFinite(e.score)).toBe(true);
  });

  it("adds a total only when both sections have estimates", () => {
    expect(estimateScore(make(20, 0.5)).total).toBeNull();
    const both = estimateScore([
      ...make(20, 0.5, "Math"),
      ...make(20, 0.5, "Reading and Writing"),
    ]);
    expect(both.total!.score).toBe(both.rw!.score + both.math!.score);
  });

  it("builds a cumulative weekly trend", () => {
    const now = new Date("2026-12-10T12:00:00");
    const history = weeklyEstimates(
      [
        ...make(20, 0.5, "Math", "Medium", new Date("2026-11-01T10:00:00")),
        ...make(20, 0.5, "Reading and Writing", "Medium", new Date("2026-12-08T10:00:00")),
      ],
      6,
      now,
    );
    expect(history).toHaveLength(6);
    expect(history[0].total).toBeNull();
    expect(history[0].math).not.toBeNull();
    expect(history[5].total).not.toBeNull();
  });
});
