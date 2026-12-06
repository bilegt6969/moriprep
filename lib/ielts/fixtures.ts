import type { IeltsTest } from "@/types/ielts";

/** A small reading test touching every question type, for unit tests. */
export function makeTest(overrides: Partial<IeltsTest> = {}): IeltsTest {
  return {
    id: "fixture",
    module: "reading",
    volume: 1,
    testNo: 1,
    title: "Fixture",
    durationMin: 10,
    source: { kind: "original" },
    sections: [
      {
        id: "s1",
        label: "Passage 1",
        body: [{ type: "paragraph", label: "A", text: "Some text." }],
        groups: [
          {
            id: "g-tfng",
            type: "tfng",
            instructions: "TRUE, FALSE or NOT GIVEN?",
            questions: [{ n: 1, prompt: "A statement." }],
          },
          {
            id: "g-mcq",
            type: "mcq-single",
            instructions: "Choose A, B or C.",
            questions: [
              {
                n: 2,
                prompt: "Which?",
                options: [
                  { key: "A", text: "a" },
                  { key: "B", text: "b" },
                  { key: "C", text: "c" },
                ],
              },
            ],
          },
          {
            id: "g-multi",
            type: "mcq-multi",
            instructions: "Choose TWO letters.",
            stem: "Which TWO?",
            options: ["A", "B", "C", "D", "E"].map((key) => ({
              key,
              text: key,
            })),
            questions: [{ n: 3 }, { n: 4 }],
          },
          {
            id: "g-head",
            type: "matching-headings",
            instructions: "Choose a heading.",
            options: [
              { key: "i", text: "one" },
              { key: "ii", text: "two" },
            ],
            questions: [{ n: 5, prompt: "Paragraph A" }],
          },
          {
            id: "g-comp",
            type: "completion",
            instructions: "ONE WORD AND/OR A NUMBER.",
            wordLimit: { words: 1, allowNumber: true },
            template: {
              blocks: [{ type: "paragraph", text: "Open at {{6}} on {{7}}." }],
            },
            questions: [{ n: 6 }, { n: 7 }],
          },
          {
            id: "g-short",
            type: "short-answer",
            instructions: "NO MORE THAN TWO WORDS.",
            wordLimit: { words: 2, allowNumber: false },
            questions: [{ n: 8, prompt: "What is it?" }],
          },
        ],
      },
    ],
    answers: {
      1: "NOT GIVEN",
      2: "B",
      3: "C (in any order)",
      4: "E (in any order)",
      5: "ii",
      6: "9.30/ 9:30",
      7: "weekend(s)",
      8: "(old) orchard",
    },
    ...overrides,
  };
}
