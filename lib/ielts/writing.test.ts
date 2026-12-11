import { describe, expect, it } from "vitest";
import { countEssayWords, roundDownHalf, taskBand, writingBand } from "./writing";

describe("countEssayWords", () => {
  it("counts words between spaces", () => {
    expect(countEssayWords("  The museum's visitors   rose sharply. ")).toBe(5);
  });

  it("counts hyphenated words and numbers as one word each", () => {
    expect(countEssayWords("A well-known gallery had 640,000 visitors")).toBe(
      6,
    );
  });

  it("ignores stray punctuation and empty text", () => {
    expect(countEssayWords("Yes - and no .")).toBe(3);
    expect(countEssayWords("")).toBe(0);
  });
});

describe("writing bands", () => {
  it("rounds a task's criteria average down to a half band", () => {
    expect(taskBand({ task: 7, cc: 7, lr: 7, gra: 6 })).toBe(6.5); // 6.75
    expect(taskBand({ task: 7, cc: 6, lr: 6, gra: 6 })).toBe(6); // 6.25
    expect(taskBand({ task: 7, cc: 7, lr: 6, gra: 6 })).toBe(6.5);
  });

  it("waits until all four criteria are rated", () => {
    expect(taskBand({ task: 7, cc: 7, lr: 7 })).toBeNull();
    expect(taskBand(undefined)).toBeNull();
  });

  it("counts Task 2 twice", () => {
    expect(writingBand(6, 7)).toBe(6.5); // 6.67
    expect(writingBand(8, 6)).toBe(6.5); // 6.67
    expect(writingBand(7, 7)).toBe(7);
    expect(writingBand(null, 7)).toBeNull();
  });

  it("handles exact halves", () => {
    expect(roundDownHalf(6.5)).toBe(6.5);
    expect(roundDownHalf(6.999)).toBe(6.5);
  });
});
