import { describe, expect, it } from "vitest";
import {
  acceptableAnswers,
  answerMatches,
  countAnswerParts,
  exceedsWordLimit,
  normalizeAnswer,
  splitAlternatives,
  stripKeyNotes,
} from "./answer-match";

describe("normalizeAnswer", () => {
  it("ignores case, curly quotes, trailing punctuation and extra spaces", () => {
    expect(normalizeAnswer("  “The  Lake.” ")).toBe("the lake");
    expect(normalizeAnswer("Tom’s")).toBe("tom's");
  });

  it("treats a hyphen like a space", () => {
    expect(normalizeAnswer("well-known")).toBe(normalizeAnswer("well known"));
    expect(normalizeAnswer("well – known")).toBe("well known");
  });
});

describe("alternatives", () => {
  it("splits on / and upper-case OR", () => {
    expect(splitAlternatives("Movie/ film")).toEqual(["Movie", "film"]);
    expect(splitAlternatives("film OR movie")).toEqual(["film", "movie"]);
  });

  it("does not split on lower-case or, or on 'and'", () => {
    expect(splitAlternatives("more or less")).toEqual(["more or less"]);
    expect(answerMatches("between 9 and 9.30", "between 9 and 9.30")).toBe(
      true,
    );
    expect(answerMatches("9.30", "between 9 and 9.30")).toBe(false);
  });

  it("keeps digits inside an alternative", () => {
    expect(answerMatches("2.30", "2.30/ two-thirty")).toBe(true);
    expect(answerMatches("two thirty", "2.30/ two-thirty")).toBe(true);
  });

  it("allows an escaped slash", () => {
    expect(answerMatches("24/7", "24\\/7")).toBe(true);
    expect(answerMatches("24", "24\\/7")).toBe(false);
  });

  it("accepts both spellings when the key lists them", () => {
    expect(answerMatches("practise", "Practice/ practise")).toBe(true);
    expect(answerMatches("colour", "Color/ colour")).toBe(true);
    expect(answerMatches("10 days", "Ten days/ 10 days")).toBe(true);
  });
});

describe("optional brackets", () => {
  it("handles optional letters inside a word", () => {
    // The scraped platform marked these wrong ("weekend s").
    expect(answerMatches("weekends", "weekend(s)")).toBe(true);
    expect(answerMatches("weekend", "weekend(s)")).toBe(true);
    expect(answerMatches("weekend s", "weekend(s)")).toBe(false);
    expect(answerMatches("blonde", "blond(e)")).toBe(true);
    expect(answerMatches("10th September", "10(th) September")).toBe(true);
    expect(answerMatches("10 September", "10(th) September")).toBe(true);
  });

  it("handles optional whole words at either end", () => {
    expect(acceptableAnswers("(small) tasks").sort()).toEqual([
      "small tasks",
      "tasks",
    ]);
    expect(acceptableAnswers("dark (colored)").sort()).toEqual([
      "dark",
      "dark colored",
    ]);
  });

  it("combines several optional parts with alternatives", () => {
    const forms = acceptableAnswers("(gardening) glove(s)/ mittens");
    expect(forms.sort()).toEqual([
      "gardening glove",
      "gardening gloves",
      "glove",
      "gloves",
      "mittens",
    ]);
  });
});

describe("marker notes", () => {
  it("drops (in any order) and (in either order)", () => {
    expect(stripKeyNotes("C (in any order)")).toBe("C");
    expect(stripKeyNotes("E (IN EITHER ORDER)")).toBe("E");
    expect(answerMatches("c", "C (in any order)")).toBe(true);
  });

  it("does not treat an empty answer as correct", () => {
    expect(answerMatches("", "")).toBe(false);
    expect(answerMatches("   ", "(optional)")).toBe(false);
  });
});

describe("word limits", () => {
  it("counts numbers separately from words", () => {
    expect(countAnswerParts("10 days")).toEqual({ words: 1, numbers: 1 });
    expect(countAnswerParts("£1,200")).toEqual({ words: 0, numbers: 1 });
  });

  it("counts a hyphenated word as one word", () => {
    expect(countAnswerParts("well-known")).toEqual({ words: 1, numbers: 0 });
  });

  it("applies ONE WORD AND/OR A NUMBER", () => {
    const limit = { words: 1, allowNumber: true };
    expect(exceedsWordLimit("10 days", limit)).toBe(false);
    expect(exceedsWordLimit("ten days", limit)).toBe(true);
    expect(exceedsWordLimit("10 20", limit)).toBe(true);
  });

  it("applies NO MORE THAN TWO WORDS, where a number counts as a word", () => {
    const limit = { words: 2, allowNumber: false };
    expect(exceedsWordLimit("old orchard", limit)).toBe(false);
    expect(exceedsWordLimit("the old orchard", limit)).toBe(true);
    expect(exceedsWordLimit("10 old trees", limit)).toBe(true);
  });
});
