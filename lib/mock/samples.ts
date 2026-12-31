/** Server only, like ./tests: sample questions without their answers. */
import { getMockTest, toPublicMock, TRY_TEST } from "./tests";
import type { MockQuestion } from "./types";

export function sampleQuestions(...numbers: number[]): MockQuestion[] {
  const { questions } = toPublicMock(getMockTest(TRY_TEST)!);
  return questions.filter((q) => numbers.includes(q.number));
}
