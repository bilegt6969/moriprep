import type { IeltsTest } from "@/types/ielts";

/** Original sample reading test, written for Mori Prep. */
const test: IeltsTest = {
  id: "reading-v1-t1",
  module: "reading",
  volume: 100,
  testNo: 1,
  title: "The Return of the Dark Sky",
  durationMin: 20,
  source: { kind: "original" },
  sections: [
    {
      id: "p1",
      label: "Passage 1",
      title: "The Return of the Dark Sky",
      body: [
        {
          type: "paragraph",
          label: "A",
          text: "For most of human history, a clear night revealed thousands of stars to the naked eye. Today, the majority of people in industrialised countries live under skies so brightened by artificial light that the Milky Way cannot be seen from their homes. Astronomers call this glow skyglow: light that is scattered by particles in the atmosphere back towards the ground. Unlike most forms of pollution, it leaves no residue behind. Switch off the source, and the stars return the same night.",
        },
        {
          type: "paragraph",
          label: "B",
          text: "The causes are not mysterious. Street lamps that spill light sideways and upwards, illuminated advertising, sports grounds and security floodlights all contribute. Much of this light is wasted: it illuminates nothing that anyone needs to see. Lighting engineers estimate that a considerable share of outdoor light in cities is directed above the horizontal, where its only effect is to brighten the sky. Poorly shielded fittings are therefore an economic problem as well as an environmental one, since the electricity used to produce wasted light must still be paid for.",
        },
        {
          type: "paragraph",
          label: "C",
          text: "The consequences extend well beyond astronomy. Many species depend on darkness. Moths are drawn to lamps and circle them until they are exhausted, which in turn reduces the pollination of night-flowering plants. Newly hatched sea turtles, which find the ocean by moving towards the brightest horizon, can be led inland towards roads and buildings. Migrating birds that navigate partly by the stars may lose their way over brightly lit cities. Researchers have also linked long exposure to light at night with disrupted sleep in humans, although the size of this effect is still debated.",
        },
        {
          type: "paragraph",
          label: "D",
          text: "In response, a movement to protect dark skies has grown since the late twentieth century. Areas with exceptionally dark night skies can now be recognised as dark-sky parks or reserves. To qualify, a site must usually measure the darkness of its sky over a period of time and show that local authorities have adopted rules on outdoor lighting. Recognition is not permanent: sites are expected to report regularly, and they can lose their status if conditions get worse.",
        },
        {
          type: "paragraph",
          label: "E",
          text: "Perhaps surprisingly, the most effective solutions are rarely expensive. Fitting shields so that lamps point only downwards, choosing warmer colours of light, which scatter less in the atmosphere, and installing timers that dim streets after midnight can all reduce skyglow considerably. Some towns that have taken these measures report lower energy bills within a few years. Residents, meanwhile, often say they had expected darker streets to feel less safe, but found that well-directed light actually improved visibility by reducing glare.",
        },
        {
          type: "paragraph",
          label: "F",
          text: "Dark-sky places have also found an unexpected economic benefit: tourism. Visitors travel to remote areas specifically to see the night sky, often in winter, when other attractions are closed. Guided stargazing evenings, observatories open to the public and accommodation that advertises its dark skies have created work in rural communities that previously depended on a short summer season. For these communities, darkness has become a resource worth protecting rather than a sign of isolation.",
        },
      ],
      groups: [
        {
          id: "p1-g1",
          type: "matching-headings",
          instructions:
            "Reading Passage 1 has six paragraphs, **A–F**. Choose the correct heading for each paragraph from the list of headings below.",
          optionsTitle: "List of Headings",
          options: [
            { key: "i", text: "Simple and affordable remedies" },
            { key: "ii", text: "The history of artificial street lighting" },
            { key: "iii", text: "Effects on wildlife and people" },
            {
              key: "iv",
              text: "A form of pollution that disappears instantly",
            },
            { key: "v", text: "An attraction outside the usual season" },
            {
              key: "vi",
              text: "Why astronomers have moved observatories abroad",
            },
            { key: "vii", text: "Light that serves no purpose" },
            {
              key: "viii",
              text: "Official recognition for the darkest places",
            },
          ],
          questions: [
            { n: 1, prompt: "Paragraph A" },
            { n: 2, prompt: "Paragraph B" },
            { n: 3, prompt: "Paragraph C" },
            { n: 4, prompt: "Paragraph D" },
            { n: 5, prompt: "Paragraph E" },
            { n: 6, prompt: "Paragraph F" },
          ],
        },
        {
          id: "p1-g2",
          type: "tfng",
          instructions:
            "Do the following statements agree with the information given in Reading Passage 1?",
          questions: [
            {
              n: 7,
              prompt:
                "Skyglow is caused by light being scattered by particles in the air.",
            },
            { n: 8, prompt: "Wasted outdoor light costs nothing to produce." },
            {
              n: 9,
              prompt:
                "Sea turtles are harmed by artificial light more than any other species.",
            },
            {
              n: 10,
              prompt:
                "A dark-sky reserve keeps its status permanently once it has been recognised.",
            },
          ],
        },
        {
          id: "p1-g3",
          type: "completion",
          instructions:
            "Complete the summary below. Choose **ONE WORD ONLY** from the passage for each answer.",
          wordLimit: { words: 1, allowNumber: false },
          template: {
            title: "Reducing skyglow",
            blocks: [
              {
                type: "paragraph",
                text: "Towns can cut skyglow by fitting {{11}} so that lamps point downwards, by using warmer colours of light, and by installing {{12}} that dim streets late at night. Many residents worried that darker streets would be less safe, but better-directed light reduced {{13}} and so improved visibility.",
              },
            ],
          },
          questions: [{ n: 11 }, { n: 12 }, { n: 13 }],
        },
        {
          id: "p1-g4",
          type: "mcq-single",
          instructions: "Choose the correct letter, **A, B, C or D**.",
          questions: [
            {
              n: 14,
              prompt: "What is the writer's main purpose in paragraph F?",
              options: [
                { key: "A", text: "to explain why rural tourism has declined" },
                {
                  key: "B",
                  text: "to describe an economic advantage of dark skies",
                },
                { key: "C", text: "to compare summer and winter tourism" },
                {
                  key: "D",
                  text: "to argue that observatories should be free to visit",
                },
              ],
            },
          ],
        },
        {
          id: "p1-g5",
          type: "mcq-multi",
          instructions: "Choose **TWO** letters, **A–E**.",
          stem: "Which TWO effects of artificial light on animals are mentioned in the passage?",
          options: [
            { key: "A", text: "insects flying until they are exhausted" },
            { key: "B", text: "birds becoming lost while migrating" },
            { key: "C", text: "fish changing their feeding times" },
            { key: "D", text: "turtles laying fewer eggs" },
            { key: "E", text: "bats leaving city centres" },
          ],
          questions: [{ n: 15 }, { n: 16 }],
        },
      ],
    },
  ],
  answers: {
    1: "iv",
    2: "vii",
    3: "iii",
    4: "viii",
    5: "i",
    6: "v",
    7: "TRUE",
    8: "FALSE",
    9: "NOT GIVEN",
    10: "FALSE",
    11: "shields",
    12: "timers",
    13: "glare",
    14: "B",
    15: "A (in any order)",
    16: "B (in any order)",
  },
};

export default test;
