import type { IeltsTest } from "@/types/ielts";
import { describe, expect, it } from "vitest";
import { makeTest } from "./fixtures";
import { validateTest } from "./validate";

/** Deep copy so a test can edit freely. */
const edit = (fn: (t: IeltsTest) => void) => {
  const t = structuredClone(makeTest());
  fn(t);
  return validateTest(t);
};

const group = (t: IeltsTest, id: string) =>
  t.sections[0].groups.find((g) => g.id === id)!;

describe("validateTest", () => {
  it("accepts the fixture", () => {
    expect(validateTest(makeTest())).toEqual([]);
  });

  it("requires a key for every question and no stray keys", () => {
    expect(edit((t) => delete t.answers[2]).join()).toMatch(
      /question 2: missing answer key/,
    );
    expect(edit((t) => (t.answers[40] = "A")).join()).toMatch(
      /answer key 40 has no question/,
    );
  });

  it("requires questions numbered 1..N in order", () => {
    const errors = edit((t) => {
      group(t, "g-mcq").questions[0].n = 3;
    });
    expect(errors.join()).toMatch(/position 2 is 3/);
  });

  it("checks TRUE/FALSE/NOT GIVEN keys are spelled out", () => {
    expect(edit((t) => (t.answers[1] = "NG")).join()).toMatch(
      /must be one of TRUE, FALSE, NOT GIVEN/,
    );
  });

  it("checks letter keys exist among the options", () => {
    expect(edit((t) => (t.answers[2] = "D")).join()).toMatch(
      /not one of its options/,
    );
    expect(edit((t) => (t.answers[5] = "iii")).join()).toMatch(
      /not in the group's options/,
    );
  });

  it("rejects a choose-TWO group with the same letter twice", () => {
    expect(edit((t) => (t.answers[4] = "C")).join()).toMatch(
      /answer letters must all differ/,
    );
  });

  it("rejects a key whose accepted forms break the word limit", () => {
    expect(edit((t) => (t.answers[6] = "half past nine")).join()).toMatch(
      /breaks the group's word limit/,
    );
  });

  it("requires every template blank to match a question exactly once", () => {
    expect(
      edit((t) => {
        group(t, "g-comp").template!.blocks = [
          { type: "paragraph", text: "Open at {{6}}." },
        ];
      }).join(),
    ).toMatch(/\{\{7\}\} exactly once/);
    expect(
      edit((t) => {
        group(t, "g-comp").template!.blocks = [
          { type: "paragraph", text: "{{6}} {{7}} {{8}}" },
        ];
      }).join(),
    ).toMatch(/blank \{\{8\}\} is not a question in this group/);
  });

  it("rejects blanks in the passage itself", () => {
    expect(
      edit((t) => {
        t.sections[0].body = [{ type: "paragraph", text: "The {{1}} grew." }];
      }).join(),
    ).toMatch(/blanks belong in question templates/);
  });

  it("rejects hotlinked images and audio", () => {
    expect(
      edit((t) => {
        t.sections[0].body!.push({
          type: "image",
          src: "https://example.com/chart.png",
          alt: "chart",
        });
      }).join(),
    ).toMatch(/must be a \/public asset we own/);
    expect(
      edit((t) => {
        t.module = "listening";
        t.sections[0].audio = { src: "//cdn.example.com/a.mp3" };
      }).join(),
    ).toMatch(/must be a \/public asset we own/);
  });

  it("requires licensed content to name its licence", () => {
    expect(edit((t) => (t.source = { kind: "licensed" })).join()).toMatch(
      /must name its licence/,
    );
    expect(
      edit(
        (t) => (t.source = { kind: "licensed", attribution: "Licence #42" }),
      ),
    ).toEqual([]);
  });

  it("requires typed groups to declare a word limit", () => {
    expect(edit((t) => delete group(t, "g-short").wordLimit).join()).toMatch(
      /need a wordLimit/,
    );
  });

  it("checks writing tests have tasks and no keys", () => {
    const errors = edit((t) => {
      t.module = "writing";
    });
    expect(errors.join()).toMatch(/writing sections need a task/);
    expect(errors.join()).toMatch(/writing tests have no answer keys/);
  });
});
