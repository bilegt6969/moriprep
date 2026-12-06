/**
 * Lesson catalog.
 *
 * The SAT skill map drives /lessons: every skill is listed, and a skill with
 * a written lesson links to /lessons/[slug]. Skills without one still link
 * straight to Question Rush practice for that skill, so nothing is a dead end.
 *
 * Domain and skill names match the question bank exactly (including the
 * data's "Standard English Convention" spelling) so practice links filter.
 */

export type LessonSection = "rw" | "math";

export interface LessonPart {
  id: string;
  label: string;
  /** What the learner has to do to finish this part (shown on the path). */
  goal?: string;
  /** The last node: unlocked when every other part is done. */
  finish?: boolean;
}

export interface Lesson {
  slug: string;
  title: string;
  summary: string;
  section: LessonSection;
  domain: string;
  skill: string;
  minutes: number;
  parts: LessonPart[];
}

export const LESSONS: Lesson[] = [
  {
    slug: "sentence-boundaries",
    title: "Sentence boundaries",
    summary:
      "Take sentences apart to see which pieces hold them up, then join complete thoughts with the right punctuation.",
    section: "rw",
    domain: "Standard English Convention",
    skill: "Boundaries",
    minutes: 12,
    parts: [
      { id: "lesson-01", label: "Meet the sentence", goal: "Find the shortest sentence that still works" },
      { id: "lesson-02", label: "Complete or not?", goal: "Sort 5 clauses" },
      { id: "lesson-03", label: "The semicolon wall", goal: "Build the wall, then break it" },
      { id: "lesson-04", label: "Period vs. semicolon", goal: "Crack the test-day shortcut" },
      { id: "lesson-05", label: "Fixing comma splices", goal: "Repair the sentence" },
      { id: "lesson-practice", label: "Finish line", goal: "Collect your trophy", finish: true },
    ],
  },
];

export const SKILL_MAP: Record<LessonSection, { domain: string; skills: string[] }[]> = {
  rw: [
    {
      domain: "Information and Ideas",
      skills: ["Central Ideas and Details", "Command of Evidence", "Inferences"],
    },
    {
      domain: "Craft and Structure",
      skills: ["Words in Context", "Text Structure and Purpose", "Cross-Text Connections"],
    },
    { domain: "Expression of Ideas", skills: ["Rhetorical Synthesis", "Transitions"] },
    { domain: "Standard English Convention", skills: ["Boundaries", "Form Structure and Sense"] },
  ],
  math: [
    {
      domain: "Algebra",
      skills: [
        "Linear equations in one variable",
        "Linear equations in two variables",
        "Linear functions",
        "Systems of two linear equations in two variables",
        "Linear inequalities in one or two variables",
      ],
    },
    {
      domain: "Advanced Math",
      skills: [
        "Equivalent expressions",
        "Nonlinear equations in one variable and systems of equations in two variables",
        "Nonlinear functions",
      ],
    },
    {
      domain: "Problem-Solving and Data Analysis",
      skills: [
        "Ratios, rates, proportional relationships, and units",
        "Percentages",
        "One-variable data: Distributions and measures of center and spread",
        "Two-variable data: Models and scatterplots",
        "Probability and conditional probability",
        "Inference from sample statistics and margin of error",
        "Evaluating statistical claims: Observational studies and experiments",
      ],
    },
    {
      domain: "Geometry and Trigonometry",
      skills: [
        "Area and volume",
        "Lines, angles, and triangles",
        "Right triangles and trigonometry",
        "Circles",
      ],
    },
  ],
};

/** The data spells it "Convention"; show the official College Board name. */
export const displayDomain = (d: string) =>
  d === "Standard English Convention" ? "Standard English Conventions" : d;

export const getLesson = (slug: string) => LESSONS.find((l) => l.slug === slug);

/** Parts that award XP (everything except the finish node). */
export const challengeParts = (lesson: Lesson) => lesson.parts.filter((p) => !p.finish);

export const lessonForSkill = (skill: string) => LESSONS.find((l) => l.skill === skill);

/** Question Rush link that practices exactly one skill. */
export function practiceHref(section: LessonSection, domain: string, skill: string) {
  const params = new URLSearchParams({ domains: domain, skills: skill });
  return `/question-rush/${section === "rw" ? "rw" : "math"}?${params.toString()}`;
}

export const LESSON_DONE_KEY = "mori.lessonsDone.v1";

export function readDoneLessons(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const v: unknown = JSON.parse(window.localStorage.getItem(LESSON_DONE_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

export function markLessonDone(slug: string, done = true) {
  try {
    const set = new Set(readDoneLessons());
    if (done) set.add(slug);
    else set.delete(slug);
    window.localStorage.setItem(LESSON_DONE_KEY, JSON.stringify([...set]));
  } catch {
    // Storage blocked: completion just isn't remembered.
  }
}
