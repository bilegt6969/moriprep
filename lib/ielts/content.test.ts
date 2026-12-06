import { IELTS_TESTS } from "@/data/ielts";
import { readdirSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { acceptableAnswers } from "./answer-match";
import { getPublicTestAt, getTest, listTests, listVolumes } from "./content";
import { gradeTest } from "./grade";
import { eachQuestion } from "./structure";
import { validateTest } from "./validate";

const DATA_DIR = path.join(__dirname, "../../data/ielts");

describe("IELTS content", () => {
  it.each(IELTS_TESTS.map((t) => [t.id, t] as const))(
    "%s is valid",
    (_id, test) => {
      expect(validateTest(test)).toEqual([]);
    },
  );

  it("registers every content file in data/ielts/index.ts", () => {
    const files = ["reading", "listening", "writing"].flatMap((dir) =>
      readdirSync(path.join(DATA_DIR, dir))
        .filter((f) => f.endsWith(".ts"))
        .map((f) => `${dir}/${f.replace(/\.ts$/, "")}`),
    );
    // Each registered test lives at <module>/v<volume>-t<testNo>.ts.
    const registered = IELTS_TESTS.map(
      (t) => `${t.module}/v${t.volume}-t${t.testNo}`,
    );
    expect(files.sort()).toEqual(registered.sort());
  });

  it("scores full marks for every accepted form of every key", () => {
    for (const test of IELTS_TESTS.filter((t) => t.module !== "writing")) {
      const forms = eachQuestion(test).map(
        ({ n }) => [String(n), acceptableAnswers(test.answers[n])] as const,
      );
      const longest = Math.max(...forms.map(([, f]) => f.length));
      for (let i = 0; i < longest; i++) {
        const responses = Object.fromEntries(
          forms.map(([n, f]) => [n, f[Math.min(i, f.length - 1)]]),
        );
        const r = gradeTest(test, responses);
        expect(r.score, `${test.id} form ${i}`).toBe(r.total);
      }
    }
  });

  it("never sends answer keys to the browser", () => {
    for (const s of listTests()) {
      const pub = getPublicTestAt(s.module, s.volume, s.testNo)!;
      expect(pub).not.toHaveProperty("answers");
      expect(pub.questionCount).toBe(s.questionCount);
    }
  });

  it("lists volumes with per-module counts", () => {
    const v1 = listVolumes().find((v) => v.number === 1);
    expect(v1?.modules).toEqual({ reading: 1, listening: 1, writing: 1 });
    expect(getTest("reading-v1-t1")?.title).toBe("The Return of the Dark Sky");
  });
});
