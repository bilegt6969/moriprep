import type { IeltsTest } from "@/types/ielts";

/** Original sample writing test, written for Mori Prep. Figures are invented. */
const test: IeltsTest = {
  id: "writing-v1-t1",
  module: "writing",
  volume: 100,
  testNo: 1,
  title: "Museum visitors and public libraries",
  durationMin: 60,
  source: { kind: "original" },
  sections: [
    {
      id: "task1",
      label: "Writing Task 1",
      groups: [],
      task: {
        kind: "task1",
        minWords: 150,
        suggestedMinutes: 20,
        prompt: [
          {
            type: "paragraph",
            text: "The table below shows the number of visitors to three museums in one city in 2000, 2010 and 2020.",
          },
          {
            type: "paragraph",
            text: "Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
          },
          {
            type: "table",
            caption: "Annual visitors (thousands)",
            head: ["Museum", "2000", "2010", "2020"],
            rows: [
              ["Science Museum", "420", "510", "640"],
              ["Art Gallery", "380", "360", "290"],
              ["History Museum", "150", "260", "270"],
            ],
          },
        ],
      },
    },
    {
      id: "task2",
      label: "Writing Task 2",
      groups: [],
      task: {
        kind: "task2",
        minWords: 250,
        suggestedMinutes: 40,
        prompt: [
          {
            type: "paragraph",
            text: "Some people think that public libraries are no longer necessary, because almost all information is now available online.",
          },
          {
            type: "paragraph",
            text: "**To what extent do you agree or disagree?**",
          },
          {
            type: "paragraph",
            text: "Give reasons for your answer and include any relevant examples from your own knowledge or experience.",
          },
        ],
      },
    },
  ],
  answers: {},
};

export default test;
