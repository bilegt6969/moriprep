/** Shared by the CSCA mock and the no-account trial. Safe for the browser. */
export type ChoiceKey = "A" | "B" | "C" | "D";
export const CHOICE_KEYS: readonly ChoiceKey[] = ["A", "B", "C", "D"];

export interface MockQuestion {
  number: number;
  topic: string;
  question: string;
  choices: Record<ChoiceKey, string>;
}

/** What the browser gets before the test is handed in: no answers. */
export interface PublicMockTest {
  id: string;
  title: string;
  /** null: no time limit. */
  durationMin: number | null;
  questions: MockQuestion[];
}

export type MockAnswers = Record<number, ChoiceKey>;

export interface GradedQuestion {
  number: number;
  chosen: ChoiceKey | null;
  correct: ChoiceKey;
  isCorrect: boolean;
}

export interface MockResult {
  testId: string;
  score: number;
  total: number;
  groups: { name: string; score: number; total: number }[];
  questions: GradedQuestion[];
}

export interface SavedMockResult {
  id: string;
  testId: string;
  score: number;
  total: number;
  createdAt: string;
}
