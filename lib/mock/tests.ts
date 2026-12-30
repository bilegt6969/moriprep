/** Server only: holds the answer keys. The browser gets `toPublicMock`. */
import cscaMath1 from "@/data/csca/math-mock-1.json";
import { TRY_QUESTIONS } from "@/data/try";
import {
  CHOICE_KEYS,
  type ChoiceKey,
  type MockAnswers,
  type MockQuestion,
  type MockResult,
  type PublicMockTest,
} from "./types";

interface KeyedQuestion extends MockQuestion {
  /** Heading its score is counted under. */
  group: string;
  correct: ChoiceKey;
}

export interface MockTest extends Omit<PublicMockTest, "questions"> {
  questions: KeyedQuestion[];
}

export const CSCA_MATH_1 = "csca-math-mock-1";
export const TRY_TEST = "try-1";

const TESTS: Record<string, MockTest> = {
  [CSCA_MATH_1]: {
    id: CSCA_MATH_1,
    title: "CSCA Mathematics, Mock 1",
    durationMin: cscaMath1.durationMin,
    questions: cscaMath1.questions.map((q) => ({
      number: q.number,
      topic: q.topic,
      group: q.module,
      question: q.question,
      choices: q.choices,
      correct: q.correct_answer as ChoiceKey,
    })),
  },
  [TRY_TEST]: {
    id: TRY_TEST,
    title: "Try 5 questions",
    durationMin: null,
    questions: TRY_QUESTIONS.map((q) => ({
      number: q.number,
      topic: q.topic,
      group: q.topic,
      question: q.question,
      choices: { ...q.choices },
      correct: q.correct_answer,
    })),
  },
};

export function getMockTest(id: unknown): MockTest | null {
  return typeof id === "string" && Object.hasOwn(TESTS, id) ? TESTS[id] : null;
}

export function toPublicMock(test: MockTest): PublicMockTest {
  return {
    id: test.id,
    title: test.title,
    durationMin: test.durationMin,
    questions: test.questions.map(({ number, topic, question, choices }) => ({
      number,
      topic,
      question,
      choices,
    })),
  };
}

/** Keeps only real answers to real questions; everything else is dropped. */
export function cleanAnswers(test: MockTest, raw: unknown): MockAnswers {
  const out: MockAnswers = {};
  if (!raw || typeof raw !== "object") return out;
  for (const q of test.questions) {
    const value = (raw as Record<string, unknown>)[String(q.number)];
    if (CHOICE_KEYS.includes(value as ChoiceKey)) out[q.number] = value as ChoiceKey;
  }
  return out;
}

export function gradeMock(test: MockTest, answers: MockAnswers): MockResult {
  const groups = new Map<string, { name: string; score: number; total: number }>();
  const questions = test.questions.map((q) => {
    const chosen = answers[q.number] ?? null;
    const isCorrect = chosen === q.correct;
    const g = groups.get(q.group) ?? { name: q.group, score: 0, total: 0 };
    g.total += 1;
    if (isCorrect) g.score += 1;
    groups.set(q.group, g);
    return {
      number: q.number,
      chosen,
      correct: q.correct,
      isCorrect,
    };
  });
  return {
    testId: test.id,
    score: questions.filter((q) => q.isCorrect).length,
    total: questions.length,
    groups: [...groups.values()],
    questions,
  };
}
