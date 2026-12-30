/** Five original SAT-style questions anyone can try without an account. */
export const TRY_QUESTIONS = [
  {
    number: 1,
    topic: "Linear equations",
    difficulty: "easy",
    question:
      "A bus pass costs 12,000 tugrik to set up and 3,500 tugrik for each week it is used. Altan has spent 40,000 tugrik on the pass. For how many weeks has Altan used it?",
    choices: { A: "7", B: "8", C: "11", D: "12" },
    correct_answer: "B",
  },
  {
    number: 2,
    topic: "Words in context",
    difficulty: "medium",
    question:
      "The museum’s first guidebook was praised for its beautiful photographs, but visitors found its maps so ______ that many of them got lost between galleries.\n\nWhich choice completes the text with the most logical and precise word?",
    choices: { A: "confusing", B: "colorful", C: "detailed", D: "affordable" },
    correct_answer: "A",
  },
  {
    number: 3,
    topic: "Quadratic functions",
    difficulty: "medium",
    question: "The function f is defined by f(x) = (x − 3)(x + 7). For what value of x does f(x) reach its minimum?",
    choices: { A: "−7", B: "−4", C: "−2", D: "3" },
    correct_answer: "C",
  },
  {
    number: 4,
    topic: "Boundaries",
    difficulty: "medium",
    question:
      "The morin khuur has only two ______ skilled players can use it to imitate the sound of a galloping horse.\n\nWhich choice completes the text so that it follows the rules of standard written English?",
    choices: { A: "strings, however", B: "strings, but", C: "strings", D: "strings but," },
    correct_answer: "B",
  },
  {
    number: 5,
    topic: "Percentages",
    difficulty: "hard",
    question:
      "The price of a jacket was raised by 25%. Later, the new price was cut by p%, which brought the jacket back to its original price. What is the value of p?",
    choices: { A: "15", B: "20", C: "25", D: "30" },
    correct_answer: "B",
  },
] as const;
