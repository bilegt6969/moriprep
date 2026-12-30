import type { IeltsTest } from "@/types/ielts";

/** Original full-length reading test, written for Mori Prep. */
const test: IeltsTest = {
  id: "reading-v100-t2",
  module: "reading",
  volume: 100,
  testNo: 2,
  title: "Horses, Clocks and Memory",
  durationMin: 60,
  source: { kind: "original" },
  sections: [
    {
      id: "p1",
      label: "Passage 1",
      title: "The Horse That Came Home",
      body: [
        {
          type: "paragraph",
          text: "On the open grassland of central Mongolia lives a horse that no one has ever truly tamed. It is small and heavily built, with a sandy coat, a pale muzzle and a dark mane that stands upright like a brush. Mongolians call it the takhi. Elsewhere it is better known as Przewalski's horse, after the Russian explorer whose expedition brought a skull and hide back to St Petersburg, where the animal was formally described in 1881. Local herders, of course, had known about it for centuries.",
        },
        {
          type: "paragraph",
          text: "The takhi is not simply a domestic horse that has run wild. Its cells contain 66 chromosomes, while those of domestic horses contain 64, although the two can breed together and produce fertile young. Scientists still disagree about the animal's distant past. A genetic study published in 2018 suggested that takhi descend from horses kept by people in what is now Kazakhstan more than five thousand years ago. If this is right, their ancestors were once managed by humans and later returned to the wild. Other researchers have questioned that reading of the evidence, and the debate is not over.",
        },
        {
          type: "paragraph",
          text: "What is not disputed is how close the takhi came to vanishing. European zoos and private collectors became eager to own them at the start of the twentieth century. Because adult takhi were too fast to catch, hunters chased the herds until the foals fell behind, and stallions defending their young were often killed. Hunting for meat, severe winters and competition with livestock for grass and water reduced the remaining herds further. The last confirmed sighting of a wild takhi was made in the Gobi in 1969. After that, the species existed only behind fences.",
        },
        {
          type: "paragraph",
          text: "Even in captivity its future was uncertain. All the takhi alive today descend from roughly a dozen animals caught in the wild, and by the end of the Second World War only a small number were still able to breed. With so few parents, inbreeding became a serious danger: foals were weaker and fewer of them survived. The answer was careful record-keeping. A studbook listing the parents of every animal was set up, which allowed zoos in different countries to exchange horses and pair those that were least closely related. Numbers slowly recovered, and by the 1980s there were many hundreds of takhi around the world.",
        },
        {
          type: "paragraph",
          text: "In 1992 the first groups were flown back to Mongolia. Some were taken to Hustai, an area of hills and valleys about a hundred kilometres from the capital, and others to the edge of the Gobi in the south-west. They were not released at once. Horses raised in zoos had never had to find water, face a Mongolian winter or defend themselves against wolves, so they were first kept in large enclosures where they could get used to the climate and form family groups. Only then were the gates opened.",
        },
        {
          type: "paragraph",
          text: "The project has had setbacks. In the winter of 2009 to 2010 Mongolia suffered a dzud, a disaster in which deep snow and extreme cold prevent animals from reaching the grass beneath. In the Gobi reserve about two thirds of the takhi died. The herd at Hustai, where conditions were less severe, came through in much better shape. The lesson was clear: a species kept in only one place can be lost in a single season, and so further sites have since been developed.",
        },
        {
          type: "paragraph",
          text: "Today the greatest long-term threat may be a quieter one. Takhi mate readily with domestic horses, and in a country with millions of them, the wild type could gradually disappear through mixing. Rangers therefore work with herding families to keep domestic stallions away from the reserves. Many of these families also earn money from visitors, which gives them a reason to want the takhi to stay. A species once listed as extinct in the wild is now classed as endangered. For most animals that label is bad news. For the takhi, it is a sign of how far it has come.",
        },
      ],
      groups: [
        {
          id: "p1-g1",
          type: "tfng",
          instructions: "Do the following statements agree with the information given in Reading Passage 1?",
          questions: [
            { n: 1, prompt: "Takhi were unknown to people in Mongolia before the nineteenth century." },
            { n: 2, prompt: "Takhi and domestic horses have different numbers of chromosomes." },
            { n: 3, prompt: "All scientists now accept that takhi descend from horses once kept by people." },
            { n: 4, prompt: "Zoos paid high prices for the first takhi brought to Europe." },
            { n: 5, prompt: "Hunters caught foals because adult takhi were too quick." },
            { n: 6, prompt: "The Hustai herd suffered greater losses than the Gobi herd in the winter of 2009 to 2010." },
          ],
        },
        {
          id: "p1-g2",
          type: "completion",
          instructions: "Complete the notes below. Choose **ONE WORD ONLY** from the passage for each answer.",
          wordLimit: { words: 1, allowNumber: false },
          template: {
            title: "Saving the takhi",
            blocks: [
              {
                type: "list",
                items: [
                  "Few parents in captivity led to {{7}}, which made foals weaker",
                  "A {{8}} recorded the parents of each animal, so that zoos could choose pairs",
                  "Horses returned to Mongolia first lived in large {{9}}",
                  "Domestic {{10}} are now kept away from the reserves to prevent mixing",
                ],
              },
            ],
          },
          questions: [{ n: 7 }, { n: 8 }, { n: 9 }, { n: 10 }],
        },
        {
          id: "p1-g3",
          type: "short-answer",
          instructions:
            "Answer the questions below. Choose **NO MORE THAN TWO WORDS AND/OR A NUMBER** from the passage for each answer.",
          wordLimit: { words: 2, allowNumber: true },
          questions: [
            { n: 11, prompt: "In what year was a wild takhi last reliably seen?" },
            { n: 12, prompt: "What Mongolian word describes a winter disaster of deep snow and extreme cold?" },
            { n: 13, prompt: "From whom do many herding families near the reserves earn extra money?" },
          ],
        },
      ],
    },
    {
      id: "p2",
      label: "Passage 2",
      title: "When Every Town Kept Its Own Time",
      body: [
        {
          type: "paragraph",
          label: "A",
          text: "Until the nineteenth century, noon was a local event. It came when the sun stood highest over the town, and the town set its clocks to match. Because the Earth turns from west to east, a place further west reached noon a little later than its neighbour. In Britain, clocks in Bristol ran about ten minutes behind those in London. Nobody considered this a fault. A journey between the two cities took the better part of a day by coach, and a watch that was ten minutes out on arrival was simply corrected.",
        },
        {
          type: "paragraph",
          label: "B",
          text: "The railway changed that. A timetable is a promise that a train will be at a certain place at a certain moment, and it means little if each station understands the moment differently. There was a more serious problem too. On lines where trains shared a single track, a misunderstanding of a few minutes could put two of them in the same place. In 1840 the Great Western Railway began to use London time at all its stations, and within a few years most other British companies had done the same.",
        },
        {
          type: "paragraph",
          label: "C",
          text: "Towns did not all give way at once. Some councils felt that their own noon was a matter of local pride, and that the sun was a better authority than a railway company. For years a number of public clocks carried two minute hands, one for local time and one for London. Travellers had to know which to trust. Only in 1880 did Parliament make a single time the legal standard throughout Great Britain, long after most people had begun to live by it.",
        },
        {
          type: "paragraph",
          label: "D",
          text: "What made a shared time possible was the electric telegraph. Before it, the only way to carry the time from one city to another was to transport a clock, and even good clocks drifted on the road. A telegraph signal arrived almost immediately. From the early 1850s the Royal Observatory at Greenwich sent out regular time signals along the wires that ran beside the railway lines. Post offices, factories and shops could set their clocks by them, and accuracy that had once belonged to astronomers became an everyday thing.",
        },
        {
          type: "paragraph",
          label: "E",
          text: "In larger countries one time for everyone was not a sensible answer, since the sun may be setting on one coast while it is still high over the other. North American railways had responded by keeping dozens of different times, and a large station might display several clocks. On 18 November 1883 the companies replaced this confusion with a small number of broad zones, each one hour apart. The change was made by the railways themselves and not by the government. In the United States it did not become law until 1918.",
        },
        {
          type: "paragraph",
          label: "F",
          text: "Zones need a starting line. In 1884 representatives of twenty-five nations met in Washington and recommended that longitude be counted from Greenwich. The choice was practical: most of the world's shipping already used charts based on that line. It was also only a recommendation. France continued to use Paris time for more than two decades, and other countries joined when it suited them. Even now the map of time zones follows politics as much as the sun. China, which is wide enough for several zones, uses one, and a few places set their clocks a half or a quarter of an hour away from their neighbours.",
        },
      ],
      groups: [
        {
          id: "p2-g1",
          type: "matching-headings",
          instructions:
            "Reading Passage 2 has six paragraphs, **A–F**. Choose the correct heading for each paragraph from the list of headings below.",
          optionsTitle: "List of Headings",
          options: [
            { key: "i", text: "An agreement that nations could ignore" },
            { key: "ii", text: "A technology that delivered the time" },
            { key: "iii", text: "The high cost of accurate clocks" },
            { key: "iv", text: "Differences that troubled no one" },
            { key: "v", text: "Dividing a continent into bands" },
            { key: "vi", text: "Why workers opposed the railway" },
            { key: "vii", text: "Local resistance to a single time" },
            { key: "viii", text: "A need for punctuality and safety" },
          ],
          questions: [
            { n: 14, prompt: "Paragraph A" },
            { n: 15, prompt: "Paragraph B" },
            { n: 16, prompt: "Paragraph C" },
            { n: 17, prompt: "Paragraph D" },
            { n: 18, prompt: "Paragraph E" },
            { n: 19, prompt: "Paragraph F" },
          ],
        },
        {
          id: "p2-g2",
          type: "mcq-single",
          instructions: "Choose the correct letter, **A, B, C or D**.",
          questions: [
            {
              n: 20,
              prompt: "Why does the writer mention coach travel in paragraph A?",
              options: [
                { key: "A", text: "to show that early watches were unreliable" },
                { key: "B", text: "to explain why small time differences did not matter" },
                { key: "C", text: "to compare the comfort of coaches and trains" },
                { key: "D", text: "to argue that Bristol was an isolated city" },
              ],
            },
            {
              n: 21,
              prompt: "What does the writer say about the law passed in 1880?",
              options: [
                { key: "A", text: "It forced railway companies to change their timetables." },
                { key: "B", text: "It was opposed by the Royal Observatory." },
                { key: "C", text: "It confirmed what most people were already doing." },
                { key: "D", text: "It allowed towns to keep a second time." },
              ],
            },
            {
              n: 22,
              prompt: "According to paragraph F, Greenwich was chosen mainly because",
              options: [
                { key: "A", text: "Britain had the most accurate observatory." },
                { key: "B", text: "France had no line of its own to offer." },
                { key: "C", text: "it lay halfway between east and west." },
                { key: "D", text: "ships were already using charts based on it." },
              ],
            },
          ],
        },
        {
          id: "p2-g3",
          type: "completion",
          instructions: "Complete the summary below. Choose **ONE WORD ONLY** from the passage for each answer.",
          wordLimit: { words: 1, allowNumber: false },
          template: {
            title: "Sharing the time",
            blocks: [
              {
                type: "paragraph",
                text: "At first the time could only be moved by carrying a {{23}} from city to city. The electric {{24}} solved this problem, and signals were sent from Greenwich along wires beside the railway. In North America, railway companies set up broad {{25}} one hour apart. Today these still reflect {{26}} as well as the position of the sun.",
              },
            ],
          },
          questions: [{ n: 23 }, { n: 24 }, { n: 25 }, { n: 26 }],
        },
      ],
    },
    {
      id: "p3",
      label: "Passage 3",
      title: "The Usefulness of Forgetting",
      body: [
        {
          type: "paragraph",
          text: "In the early 1880s a German scholar named Hermann Ebbinghaus set out to measure something that most people thought could not be measured. Working alone, with himself as the only subject, he learned long lists of meaningless syllables and then tested how much effort it took to learn them again after an hour, a day or a month. His results, published in 1885, showed that forgetting is fastest at the beginning. A large part of what he had learned was gone within a day; what remained after that faded far more slowly. The curve he drew is still printed in textbooks.",
        },
        {
          type: "paragraph",
          text: "The curve is usually presented as bad news, a picture of the mind as a leaking bucket. I think that is a mistake. Ebbinghaus also found that lists he had studied on several different days were kept much better than lists he had studied for the same total time in one sitting. In other words, a memory that has been allowed to weaken a little and is then renewed becomes stronger than one that was never given the chance to fade. Psychologists call this the spacing effect, and it is one of the most dependable findings in their field.",
        },
        {
          type: "paragraph",
          text: "A second finding points in the same direction. In 2006 Henry Roediger and Jeffrey Karpicke asked students to learn short passages. Some read a passage repeatedly. Others read it and then tried to write down what they could remember, without looking. Five minutes later the readers did better. A week later the order was reversed, and the students who had tested themselves remembered considerably more. The act of pulling something out of memory, it seems, does more than show what is there. It changes it.",
        },
        {
          type: "paragraph",
          text: "Why, then, do so few people study in this way? The answer is that it feels wrong. Reading a page for the third time is comfortable. The words are familiar, and it is easy to confuse familiarity with knowledge. Trying to recall the page with the book shut is slow and often embarrassing. The psychologist Robert Bjork has given the name \"desirable difficulties\" to conditions like these, which make learning harder at the time and better in the long run. He has pointed out that learners, and sometimes their teachers, judge a method by how smoothly it goes today, which is exactly the wrong test.",
        },
        {
          type: "paragraph",
          text: "Bjork and his colleague Nate Kornell gave a striking example in 2008. They showed people paintings by a dozen little-known artists. The works of some artists were shown together, one after another; those of others were mixed. Afterwards people were better at recognising the style of an artist whose works had been mixed with others. Yet when asked, most of them said that seeing the works together had helped them more. They had just taken a test that proved otherwise, and still they trusted the feeling.",
        },
        {
          type: "paragraph",
          text: "None of this means that every difficulty is helpful. A lecture in a language one does not speak is difficult, and nothing is learned from it. A test with no correct answers provided afterwards may leave errors in place. The effort has to be of the right kind, and the learner must have a reasonable chance of success. It would also be wrong to claim that these methods suit every goal equally. Most of the early experiments used word lists and short texts, and skills such as writing an essay are harder to study under controlled conditions, though later work in classrooms has been encouraging.",
        },
        {
          type: "paragraph",
          text: "Still, the practical message is unusually clear for a science that often speaks with caution. Close the book sooner. Return to it later than feels comfortable. Mix one kind of problem with another. Schools could do much of this at no cost, simply by asking a few questions about last month's work at the start of each lesson. What stands in the way is not money or evidence but our preference for feeling that we have learned over the slower business of learning. Forgetting is not the enemy of memory. Handled properly, it is one of its tools.",
        },
      ],
      groups: [
        {
          id: "p3-g1",
          type: "ynng",
          instructions: "Do the following statements agree with the views of the writer in Reading Passage 3?",
          questions: [
            { n: 27, prompt: "Ebbinghaus's curve is generally interpreted too negatively." },
            { n: 28, prompt: "The spacing effect has proved to be unreliable." },
            { n: 29, prompt: "Ebbinghaus would have reached different results with a larger group of subjects." },
            { n: 30, prompt: "Feeling that a page is familiar is good evidence that it has been learned." },
            { n: 31, prompt: "Some kinds of difficulty do nothing to help a learner." },
            { n: 32, prompt: "Schools would need extra funds to make use of these findings." },
          ],
        },
        {
          id: "p3-g2",
          type: "mcq-single",
          instructions: "Choose the correct letter, **A, B, C or D**.",
          questions: [
            {
              n: 33,
              prompt: "What did Ebbinghaus discover about the speed of forgetting?",
              options: [
                { key: "A", text: "It is steady from the first day to the last." },
                { key: "B", text: "It is greatest soon after learning." },
                { key: "C", text: "It increases after about a month." },
                { key: "D", text: "It depends on the meaning of the material." },
              ],
            },
            {
              n: 34,
              prompt: "In the 2006 study, students who read the passage repeatedly",
              options: [
                { key: "A", text: "did better than the others only in the short term." },
                { key: "B", text: "did better than the others after a week." },
                { key: "C", text: "did worse than the others at every stage." },
                { key: "D", text: "remembered the same amount as the others." },
              ],
            },
            {
              n: 35,
              prompt: "What surprised the writer about the people in the paintings study?",
              options: [
                { key: "A", text: "They could not recognise any of the artists." },
                { key: "B", text: "They preferred paintings by famous artists." },
                { key: "C", text: "They kept a belief that their own results contradicted." },
                { key: "D", text: "They refused to take the final test." },
              ],
            },
            {
              n: 36,
              prompt: "What is the writer's main point in the final paragraph?",
              options: [
                { key: "A", text: "More research is needed before schools change." },
                { key: "B", text: "The main obstacle is how learning feels to us." },
                { key: "C", text: "Lessons should be shorter than they are now." },
                { key: "D", text: "Forgetting can be avoided with enough practice." },
              ],
            },
          ],
        },
        {
          id: "p3-g3",
          type: "matching",
          instructions:
            "Look at the following statements and the list of researchers below. Match each statement with the correct researcher or researchers, **A–D**. You may use any letter more than once.",
          optionsTitle: "List of Researchers",
          options: [
            { key: "A", text: "Hermann Ebbinghaus" },
            { key: "B", text: "Henry Roediger and Jeffrey Karpicke" },
            { key: "C", text: "Robert Bjork (working alone)" },
            { key: "D", text: "Robert Bjork and Nate Kornell" },
          ],
          questions: [
            { n: 37, prompt: "showed the benefit of mixing examples from different sources" },
            { n: 38, prompt: "used only one person as a subject" },
            { n: 39, prompt: "introduced a term for obstacles that improve learning over time" },
            { n: 40, prompt: "compared rereading with recalling from memory" },
          ],
        },
      ],
    },
  ],
  answers: {
    1: "FALSE",
    2: "TRUE",
    3: "FALSE",
    4: "NOT GIVEN",
    5: "TRUE",
    6: "FALSE",
    7: "inbreeding",
    8: "studbook",
    9: "enclosures",
    10: "stallions",
    11: "1969",
    12: "dzud",
    13: "visitors",
    14: "iv",
    15: "viii",
    16: "vii",
    17: "ii",
    18: "v",
    19: "i",
    20: "B",
    21: "C",
    22: "D",
    23: "clock",
    24: "telegraph",
    25: "zones",
    26: "politics",
    27: "YES",
    28: "NO",
    29: "NOT GIVEN",
    30: "NO",
    31: "YES",
    32: "NO",
    33: "B",
    34: "A",
    35: "C",
    36: "B",
    37: "D",
    38: "A",
    39: "C",
    40: "B",
  },
};

export default test;
