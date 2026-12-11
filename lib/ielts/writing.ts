/**
 * Words as IELTS examiners count them: anything between spaces, so a
 * hyphenated word or a number is one word, and stray punctuation is not.
 */
export function countEssayWords(text: string): number {
  return String(text ?? "")
    .trim()
    .split(/\s+/)
    .filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
}

export type WritingCriterion = "task" | "cc" | "lr" | "gra";
export type TaskKind = "task1" | "task2";

export const CRITERIA: WritingCriterion[] = ["task", "cc", "lr", "gra"];

export function criterionName(c: WritingCriterion, kind: TaskKind): string {
  if (c === "task") return kind === "task1" ? "Task Achievement" : "Task Response";
  return {
    cc: "Coherence and Cohesion",
    lr: "Lexical Resource",
    gra: "Grammatical Range and Accuracy",
  }[c];
}

/** Bands a student can give themselves, lowest first. */
export const RATING_BANDS = [4, 5, 6, 7, 8, 9] as const;

type Ladder = Record<(typeof RATING_BANDS)[number], string>;

/**
 * Short paraphrases of the public IELTS Writing band descriptors, one line
 * per band, so a student can place their own essay. Not the official wording.
 */
const TASK_LADDER: Record<TaskKind, Ladder> = {
  task1: {
    9: "Every part of the task is covered fully, with a clear, well-chosen overview.",
    8: "All requirements are covered well; a clear overview; key features are highlighted with figures.",
    7: "All requirements are covered; a clear overview of the main trends or differences; key features could be extended.",
    6: "An overview is attempted; key features are covered, but some details are missing, wrong or irrelevant.",
    5: "Mostly lists details with no clear overview; some key features are missing or the data is inaccurate.",
    4: "Key features are missed or confused; the format may be wrong.",
  },
  task2: {
    9: "Every part of the question is answered fully; the position is developed with well-supported ideas.",
    8: "Every part is answered well; ideas are relevant, extended and supported.",
    7: "All parts are addressed; the position is clear throughout; main ideas are extended and supported.",
    6: "All parts are addressed, some more than others; some ideas are under-developed or the conclusion is unclear.",
    5: "The question is only partly answered; the position is unclear at times; ideas are limited or repetitive.",
    4: "The answer is minimal or off the point; the position is unclear; few ideas, poorly supported.",
  },
};

const LADDERS: Record<Exclude<WritingCriterion, "task">, Ladder> = {
  cc: {
    9: "Linking is so natural it goes unnoticed; paragraphing is skilful.",
    8: "Ideas are sequenced logically throughout; linking and paragraphing are well managed.",
    7: "Clear progression; a range of linking words with some over- or under-use; each paragraph has one clear topic.",
    6: "Coherent overall; linking is sometimes faulty or mechanical; paragraphing is not always logical.",
    5: "Some organisation but progression is unclear; linking is limited or overused; paragraphing is weak.",
    4: "Ideas are not arranged coherently; linking is basic and repetitive; paragraphs are missing or confusing.",
  },
  lr: {
    9: "Wide, natural, precise vocabulary; only rare slips.",
    8: "Wide vocabulary used flexibly; less common words handled skilfully with occasional slips.",
    7: "Enough range for some precision; less common words and collocations; occasional word-choice or spelling errors.",
    6: "Adequate range; less common words are attempted with some errors; spelling errors rarely block meaning.",
    5: "Limited range; noticeable spelling and word-form errors that make the reader work.",
    4: "Basic, repetitive vocabulary; frequent errors that strain the reader.",
  },
  gra: {
    9: "A wide range of structures used freely and accurately; only rare slips.",
    8: "A wide range of structures; most sentences are error-free.",
    7: "A variety of complex structures; frequent error-free sentences; a few errors remain.",
    6: "A mix of simple and complex sentences; some grammar and punctuation errors that rarely reduce clarity.",
    5: "Limited range; complex sentences are less accurate than simple ones; frequent errors.",
    4: "Mostly simple sentences; frequent errors that cause difficulty.",
  },
};

export function descriptor(
  c: WritingCriterion,
  kind: TaskKind,
  band: number,
): string | undefined {
  const ladder = c === "task" ? TASK_LADDER[kind] : LADDERS[c];
  return ladder[band as keyof Ladder];
}

/** 6.75 -> 6.5, 6.25 -> 6. Writing averages round down to a half band. */
export const roundDownHalf = (x: number) => Math.floor(x * 2 + 1e-9) / 2;

/** A task's band: the mean of its four criteria, or null until all are rated. */
export function taskBand(
  ratings: Partial<Record<WritingCriterion, number>> | undefined,
): number | null {
  const values = CRITERIA.map((c) => ratings?.[c]);
  if (values.some((v) => typeof v !== "number")) return null;
  return roundDownHalf((values as number[]).reduce((s, v) => s + v, 0) / 4);
}

/**
 * The Writing band from both task bands. Task 2 carries twice the weight of
 * Task 1, as on the real test.
 */
export function writingBand(task1: number | null, task2: number | null) {
  if (task1 === null || task2 === null) return null;
  return roundDownHalf((task1 + 2 * task2) / 3);
}
