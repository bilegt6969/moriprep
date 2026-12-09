import type {
  IeltsTest,
  IeltsTestSummary,
  PublicIeltsTest,
} from "@/types/ielts";
import { questionCount } from "./structure";

/**
 * The test as the browser may see it: no answer keys, and no listening
 * script once a real recording exists (the script contains the answers).
 */
export function toPublicTest(test: IeltsTest): PublicIeltsTest {
  // Spread keeps every field except `answers`.
  const { answers: _answers, ...rest } = test;
  return {
    ...rest,
    sections: test.sections.map((section) => {
      if (!section.audio?.src) return section;
      const { script: _script, ...audio } = section.audio;
      return { ...section, audio };
    }),
    questionCount: questionCount(test),
  };
}

export function summarizeTest(test: IeltsTest): IeltsTestSummary {
  return {
    id: test.id,
    module: test.module,
    volume: test.volume,
    testNo: test.testNo,
    title: test.title,
    durationMin: test.durationMin,
    questionCount: questionCount(test),
    sectionCount: test.sections.length,
    sectionTitles: test.sections.map((s) => s.title ?? s.label),
  };
}
