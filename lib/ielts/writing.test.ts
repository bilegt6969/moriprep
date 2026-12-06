import { describe, expect, it } from "vitest";
import { countEssayWords } from "./writing";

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
