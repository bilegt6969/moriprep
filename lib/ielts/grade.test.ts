import { describe, expect, it } from "vitest";
import { makeTest } from "./fixtures";
import { gradeTest, parseResponses } from "./grade";
import { toPublicTest } from "./public";

const allRight = {
  "1": "NOT GIVEN",
  "2": "B",
  "3": "C",
  "4": "E",
  "5": "ii",
  "6": "9.30",
  "7": "weekends",
  "8": "old orchard",
};

describe("gradeTest", () => {
  it("marks a fully correct paper", () => {
    const r = gradeTest(makeTest(), allRight);
    expect(r.score).toBe(8);
    expect(r.total).toBe(8);
    // An 8-question set is not a full paper, so it gets no band.
    expect(r.band).toBeNull();
    expect(r.bandBasis).toBeNull();
  });

  it("marks blanks wrong and shows the key without notes", () => {
    const r = gradeTest(makeTest(), {});
    expect(r.score).toBe(0);
    expect(r.results["1"]).toEqual({
      correct: false,
      given: "",
      answer: "NOT GIVEN",
    });
    expect(r.results["7"].answer).toBe("weekend(s)");
  });

  it("scores choose-TWO letters as a set, in either order", () => {
    const r = gradeTest(makeTest(), { "3": "E", "4": "C" });
    expect(r.results["3"].correct).toBe(true);
    expect(r.results["4"].correct).toBe(true);
    expect(r.results["3"].answer).toBe("C, E");
  });

  it("counts a repeated letter only once", () => {
    const r = gradeTest(makeTest(), { "3": "C", "4": "C" });
    expect(r.results["3"].correct).toBe(true);
    expect(r.results["4"].correct).toBe(false);
  });

  it("gives one mark for one right letter out of two", () => {
    const r = gradeTest(makeTest(), { "3": "A", "4": "E" });
    expect([r.results["3"].correct, r.results["4"].correct]).toEqual([
      false,
      true,
    ]);
  });

  it("marks an answer over the word limit wrong, even when it contains the key", () => {
    const r = gradeTest(makeTest(), { "8": "the old orchard" });
    expect(r.results["8"]).toMatchObject({ correct: false, overLimit: true });
  });

  it("is case-insensitive for letters and headings", () => {
    const r = gradeTest(makeTest(), { "2": "b", "5": "II", "1": "not given" });
    expect(
      r.results["1"].correct &&
        r.results["2"].correct &&
        r.results["5"].correct,
    ).toBe(true);
  });

  it("refuses writing tests", () => {
    expect(() => gradeTest(makeTest({ module: "writing" }), {})).toThrow();
  });
});

describe("parseResponses", () => {
  const test = makeTest();

  it("accepts known question numbers with string answers", () => {
    expect(parseResponses({ responses: { "1": "TRUE" } }, test)).toEqual({
      ok: true,
      responses: { "1": "TRUE" },
    });
  });

  it("rejects unknown questions, non-strings and bad shapes", () => {
    expect(parseResponses({ responses: { "99": "x" } }, test).ok).toBe(false);
    expect(parseResponses({ responses: { "1": 3 } }, test).ok).toBe(false);
    expect(parseResponses({ responses: [] }, test).ok).toBe(false);
    expect(parseResponses(null, test).ok).toBe(false);
  });

  it("truncates very long answers", () => {
    const r = parseResponses({ responses: { "8": "x".repeat(5000) } }, test);
    expect(r.ok && r.responses["8"].length).toBe(200);
  });
});

describe("toPublicTest", () => {
  it("removes the answer keys", () => {
    const pub = toPublicTest(makeTest());
    expect("answers" in pub).toBe(false);
    expect(JSON.stringify(pub)).not.toContain("weekend(s)");
    expect(pub.questionCount).toBe(8);
  });

  it("drops the listening script once a recording exists, keeps it otherwise", () => {
    const script = [{ speaker: "A", text: "The answer is weekends." }];
    const base = makeTest({ module: "listening" });
    const withAudio = makeTest({
      module: "listening",
      sections: [
        { ...base.sections[0], audio: { src: "/ielts/audio/x.mp3", script } },
      ],
    });
    const withoutAudio = makeTest({
      module: "listening",
      sections: [{ ...base.sections[0], audio: { script } }],
    });
    expect(toPublicTest(withAudio).sections[0].audio).toEqual({
      src: "/ielts/audio/x.mp3",
    });
    expect(toPublicTest(withoutAudio).sections[0].audio?.script).toEqual(
      script,
    );
  });
});
