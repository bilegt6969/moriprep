/**
 * IELTS Academic test model.
 *
 * A test is a list of sections (reading passages, listening parts, writing
 * tasks). Reading and listening sections hold question *groups*, which mirror
 * the "Questions 1-6 / instructions / items" blocks of a real paper. Answer
 * keys live beside the sections, keyed by question number, and never reach
 * the browser: see `toPublicTest` in lib/ielts/public.ts.
 */

export type IeltsModule = "reading" | "listening" | "writing";

export const IELTS_MODULES: readonly IeltsModule[] = [
  "reading",
  "listening",
  "writing",
];

/**
 * Rich text inside a block may contain:
 *   `{{12}}`    an answer blank for question 12 (completion groups only)
 *   `**bold**`  emphasis, e.g. "Write **ONE WORD ONLY**"
 */
export type Block =
  | { type: "heading"; text: string }
  /** `label` letters a paragraph ("A", "B", ...) for matching questions. */
  | { type: "paragraph"; text: string; label?: string }
  | { type: "list"; items: string[] }
  | { type: "table"; caption?: string; head?: string[]; rows: string[][] }
  /** `src` must be an asset we own, served from /public. */
  | { type: "image"; src: string; alt: string; caption?: string };

export type QuestionType =
  | "tfng"
  | "ynng"
  | "mcq-single"
  /** "Choose TWO letters": one question number per letter, marked as a set. */
  | "mcq-multi"
  /** Match each item to a letter from a shared list (people, places, ...). */
  | "matching"
  /** Match paragraphs to a list of headings written as roman numerals. */
  | "matching-headings"
  /** Notes / table / summary / sentence completion with typed answers. */
  | "completion"
  | "short-answer";

export interface IeltsOption {
  /** "A", "B", ... or "i", "ii", ... for headings. */
  key: string;
  text: string;
}

export interface IeltsQuestion {
  n: number;
  /** Optional for completion items whose blank sits in the group template. */
  prompt?: string;
  /** Per-question choices (mcq-single). */
  options?: IeltsOption[];
}

export interface WordLimit {
  /** Most words allowed ("NO MORE THAN TWO WORDS" -> 2). */
  words: number;
  /** "AND/OR A NUMBER": one number may be added on top of the words. */
  allowNumber: boolean;
}

export interface QuestionGroup {
  id: string;
  type: QuestionType;
  /** "Choose the correct letter, A, B or C." May use **bold**. */
  instructions: string;
  /** Required for completion and short-answer groups. */
  wordLimit?: WordLimit;
  /** Shared choices: matching lists, heading lists, mcq-multi letters. */
  options?: IeltsOption[];
  /** Heading shown above the shared options ("List of Headings"). */
  optionsTitle?: string;
  /** The question asked once for a whole mcq-multi group. */
  stem?: string;
  /** Notes / table / summary with `{{n}}` blanks for completion groups. */
  template?: { title?: string; blocks: Block[] };
  questions: IeltsQuestion[];
}

export interface ScriptLine {
  speaker: string;
  text: string;
}

export interface IeltsAudio {
  /** Recording we own, served from /public. */
  src?: string;
  /**
   * Spoken script. Used for read-aloud playback when there is no recording
   * yet, and as the transcript. Dropped from the public test when `src` is
   * set, because it contains the answers.
   */
  script?: ScriptLine[];
}

export interface WritingTask {
  kind: "task1" | "task2";
  minWords: number;
  suggestedMinutes: number;
  prompt: Block[];
}

export interface IeltsSection {
  id: string;
  /** "Passage 1", "Part 1", "Writing Task 1". */
  label: string;
  title?: string;
  /** Reading passage text. */
  body?: Block[];
  audio?: IeltsAudio;
  groups: QuestionGroup[];
  task?: WritingTask;
}

export interface IeltsSource {
  /**
   * `original`: written by us. `licensed`: used under a written licence, which
   * `attribution` must name. Third-party content with neither is rejected.
   */
  kind: "original" | "licensed";
  attribution?: string;
}

/** A full test as authored, answer keys included. Server-side only. */
export interface IeltsTest {
  id: string;
  module: IeltsModule;
  volume: number;
  testNo: number;
  title: string;
  durationMin: number;
  source: IeltsSource;
  sections: IeltsSection[];
  /**
   * Question number -> official key, written in IELTS key notation:
   *   "film/ movie"      alternatives
   *   "weekend(s)"       optional letters or words
   *   "C (in any order)" note, ignored when marking
   * Empty for writing tests.
   */
  answers: Record<number, string>;
}

/** What the browser receives: no answer keys. */
export type PublicIeltsTest = Omit<IeltsTest, "answers"> & {
  questionCount: number;
};

/** Lightweight entry for library and volume pages. */
export interface IeltsTestSummary {
  id: string;
  module: IeltsModule;
  volume: number;
  testNo: number;
  title: string;
  durationMin: number;
  questionCount: number;
  sectionCount: number;
  /** Passage titles (or section labels) in order. */
  sectionTitles: string[];
}

export interface IeltsVolume {
  number: number;
  /** "Cambridge IELTS 20", "Mori Prep Originals". */
  title: string;
  /** "Book 20", "Originals". */
  shortTitle: string;
  series: "cambridge" | "original";
  /** Who holds the rights, shown in the library footer. */
  attribution?: string;
  /** How many tests each module has in this volume. */
  modules: Record<IeltsModule, number>;
}

/** Question number (as a string) -> what the student entered. */
export type IeltsResponses = Record<string, string>;

export interface QuestionResult {
  correct: boolean;
  given: string;
  /** The key as it should be shown ("weekend(s)", "B"). */
  answer: string;
  /** Set when a typed answer went over the group's word limit. */
  overLimit?: boolean;
}

export interface GradeResult {
  score: number;
  total: number;
  results: Record<string, QuestionResult>;
  /** Null for anything but a full 40-question paper. */
  band: number | null;
  /** `estimate` below band 4, where no table is published. */
  bandBasis: "official" | "estimate" | null;
}
