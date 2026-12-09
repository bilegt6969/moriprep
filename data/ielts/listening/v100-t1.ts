import type { IeltsTest } from "@/types/ielts";

/**
 * Original sample listening test, written for Mori Prep. There is no
 * recording yet, so the player reads the script aloud. Add `audio.src`
 * (an mp3 in /public/ielts/audio) and the script stops being sent to the
 * browser.
 */
const test: IeltsTest = {
  id: "listening-v1-t1",
  module: "listening",
  volume: 100,
  testNo: 1,
  title: "Hollins Park Volunteers",
  durationMin: 15,
  source: { kind: "original" },
  sections: [
    {
      id: "part1",
      label: "Part 1",
      title: "A phone call to a volunteer centre",
      audio: {
        script: [
          {
            speaker: "Organiser",
            text: "Good morning, Hollins Park volunteer centre. How can I help?",
          },
          {
            speaker: "Caller",
            text: "Hi. I saw a poster about the tree-planting project, and I'd like to sign up.",
          },
          {
            speaker: "Organiser",
            text: "Wonderful. Can I take your name first?",
          },
          {
            speaker: "Caller",
            text: "Yes, it's Tom Darrow. That's D, A, double R, O, W.",
          },
          {
            speaker: "Organiser",
            text: "Thanks, Tom. Can I ask what made you interested?",
          },
          {
            speaker: "Caller",
            text: "Well, I enjoy being outdoors, and it would be nice to meet people. But really, I'm hoping to work in forestry, so I need some practical experience for my job applications.",
          },
          {
            speaker: "Organiser",
            text: "That makes sense. Plenty of our volunteers have gone on to jobs in conservation. So, we used to meet on Sundays, but we found more people were free at the start of the weekend, so now it's every Saturday morning.",
          },
          { speaker: "Caller", text: "And where do I go? To your office?" },
          {
            speaker: "Organiser",
            text: "No, not here. We all meet at the boathouse, which is just inside the main gate, by the lake.",
          },
          { speaker: "Caller", text: "Great. What time do you start?" },
          {
            speaker: "Organiser",
            text: "Nine o'clock for most of the year. In winter it stays dark quite late, so from November we start an hour later, at ten. We keep going when it rains, though, unless it's really stormy.",
          },
          { speaker: "Caller", text: "Do I need any special equipment?" },
          {
            speaker: "Organiser",
            text: "We give everyone spades and all the other tools, so please don't bring your own. But do bring gardening gloves, because we don't have enough to lend, and a packed lunch.",
          },
          { speaker: "Caller", text: "What about boots?" },
          {
            speaker: "Organiser",
            text: "Wear something sturdy, but I'm afraid we can't provide boots. We do have a big urn, though, so there are always hot drinks at the break.",
          },
          {
            speaker: "Caller",
            text: "Lovely. Is there any transport from the station?",
          },
          {
            speaker: "Organiser",
            text: "There used to be a minibus, but not any more. It's only a ten-minute walk. And we used to give out certificates, but now we just send everyone a thank-you email at the end of the season.",
          },
          {
            speaker: "Caller",
            text: "OK. My younger brother might want to come too. He's fifteen.",
          },
          {
            speaker: "Organiser",
            text: "Young people are very welcome, but anyone under sixteen needs an adult with them. From sixteen you can come on your own.",
          },
          {
            speaker: "Caller",
            text: "Right, I'll bring him with me, then. How do you decide where people work?",
          },
          {
            speaker: "Organiser",
            text: "It depends on experience. Beginners like you start in the north meadow, where the ground is soft and easy to dig. Families with children usually plant hedges around the playground, so they're close to the toilets. And our experienced volunteers are restoring the old orchard, which needs careful pruning as well as planting.",
          },
          {
            speaker: "Caller",
            text: "What about the lakeside? I thought that was on the poster.",
          },
          { speaker: "Organiser", text: "That part was finished last year." },
          {
            speaker: "Caller",
            text: "And how many trees are you hoping to plant?",
          },
          {
            speaker: "Organiser",
            text: "Last season we managed about nine hundred. This season, the target is twelve hundred.",
          },
          {
            speaker: "Caller",
            text: "That's ambitious. I'll see you on Saturday, then.",
          },
        ],
      },
      groups: [
        {
          id: "part1-g1",
          type: "completion",
          instructions:
            "Complete the notes below. Write **NO MORE THAN TWO WORDS AND/OR A NUMBER** for each answer.",
          wordLimit: { words: 2, allowNumber: true },
          template: {
            title: "Hollins Park tree-planting volunteers",
            blocks: [
              {
                type: "list",
                items: [
                  "Caller's surname: {{1}}",
                  "Volunteering takes place every {{2}} morning",
                  "Meeting point: the {{3}}, near the main gate",
                  "Volunteers should bring {{4}} and a packed lunch",
                  "Minimum age to come without an adult: {{5}}",
                ],
              },
            ],
          },
          questions: [{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }, { n: 5 }],
        },
        {
          id: "part1-g2",
          type: "mcq-single",
          instructions: "Choose the correct letter, **A, B or C**.",
          questions: [
            {
              n: 6,
              prompt: "Why does Tom want to volunteer?",
              options: [
                { key: "A", text: "to meet new people" },
                { key: "B", text: "to spend more time outdoors" },
                { key: "C", text: "to gain experience for a job" },
              ],
            },
            {
              n: 7,
              prompt: "What does the organiser say about the work in winter?",
              options: [
                { key: "A", text: "It is cancelled when it rains." },
                { key: "B", text: "It starts later in the morning." },
                { key: "C", text: "It involves more indoor tasks." },
              ],
            },
          ],
        },
        {
          id: "part1-g3",
          type: "mcq-multi",
          instructions: "Choose **TWO** letters, **A–E**.",
          stem: "Which TWO things does the volunteer centre provide?",
          options: [
            { key: "A", text: "tools" },
            { key: "B", text: "transport from the station" },
            { key: "C", text: "hot drinks" },
            { key: "D", text: "boots" },
            { key: "E", text: "a certificate" },
          ],
          questions: [{ n: 8 }, { n: 9 }],
        },
        {
          id: "part1-g4",
          type: "matching",
          instructions:
            "Where in the park will each group of volunteers work? Choose **THREE** answers from the box and write the correct letter, **A–E**, next to questions 10–12.",
          optionsTitle: "Areas of the park",
          options: [
            { key: "A", text: "the lakeside" },
            { key: "B", text: "the north meadow" },
            { key: "C", text: "the playground" },
            { key: "D", text: "the car park" },
            { key: "E", text: "the old orchard" },
          ],
          questions: [
            { n: 10, prompt: "beginners" },
            { n: 11, prompt: "families with children" },
            { n: 12, prompt: "experienced volunteers" },
          ],
        },
        {
          id: "part1-g5",
          type: "short-answer",
          instructions:
            "Answer the question below. Write **NO MORE THAN TWO WORDS AND/OR A NUMBER**.",
          wordLimit: { words: 2, allowNumber: true },
          questions: [
            {
              n: 13,
              prompt:
                "How many trees does the group hope to plant this season?",
            },
          ],
        },
      ],
    },
  ],
  answers: {
    1: "Darrow",
    2: "Saturday",
    3: "boathouse/ boat house",
    4: "(gardening) gloves",
    5: "16/ sixteen",
    6: "C",
    7: "B",
    8: "A (in any order)",
    9: "C (in any order)",
    10: "B",
    11: "C",
    12: "E",
    13: "1,200/ 1200/ twelve hundred",
  },
};

export default test;
