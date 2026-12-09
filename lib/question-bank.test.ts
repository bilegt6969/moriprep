import { afterEach, describe, expect, it } from "vitest";
import { getBankQuestion, gradeAnswer, setQuestionBankForTesting } from "./question-bank";

describe("question bank grading", () => {
  afterEach(() => setQuestionBankForTesting(null));

  it("grades multiple choice by letter, case-insensitively", () => {
    const q = { id: "x", section: "Reading and Writing" as const, domain: null, skill: null, difficulty: "Easy" as const, isSpr: false, correctAnswer: "B", acceptedAnswers: null };
    expect(gradeAnswer(q, "B")).toBe(true);
    expect(gradeAnswer(q, " b ")).toBe(true);
    expect(gradeAnswer(q, "C")).toBe(false);
  });

  it("grades typed math answers with equivalent forms", () => {
    const q = { id: "y", section: "Math" as const, domain: null, skill: null, difficulty: "Hard" as const, isSpr: true, correctAnswer: "4.41", acceptedAnswers: ["4.41", "441/100"] };
    expect(gradeAnswer(q, "441/100")).toBe(true);
    expect(gradeAnswer(q, "4.4")).toBe(false);
  });

  it("loads the real question files", () => {
    // 84b5125b is the first RW question; 1016a301 a typed math one.
    expect(getBankQuestion("84b5125b")?.correctAnswer).toBe("B");
    expect(getBankQuestion("1016a301")?.isSpr).toBe(true);
    expect(getBankQuestion("does-not-exist")).toBeUndefined();
  });
});
