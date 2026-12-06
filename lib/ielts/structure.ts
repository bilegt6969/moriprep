import type {
  IeltsQuestion,
  IeltsSection,
  IeltsTest,
  PublicIeltsTest,
  QuestionGroup,
} from "@/types/ielts";

export interface QuestionRef {
  n: number;
  question: IeltsQuestion;
  group: QuestionGroup;
  section: IeltsSection;
}

/** Every question in paper order. */
export function eachQuestion(test: Pick<IeltsTest, "sections">): QuestionRef[] {
  const out: QuestionRef[] = [];
  for (const section of test.sections) {
    for (const group of section.groups) {
      for (const question of group.questions) {
        out.push({ n: question.n, question, group, section });
      }
    }
  }
  return out;
}

export function questionCount(test: Pick<IeltsTest, "sections">): number {
  return eachQuestion(test).length;
}

/** First and last question numbers of a group. */
export function groupRange(group: QuestionGroup): [number, number] {
  const ns = group.questions.map((q) => q.n);
  return [Math.min(...ns), Math.max(...ns)];
}

export function rangeLabel(group: QuestionGroup): string {
  const [a, b] = groupRange(group);
  if (a === b) return `Question ${a}`;
  return b === a + 1 ? `Questions ${a} and ${b}` : `Questions ${a}–${b}`;
}

/** `{{12}}` blank tokens in a piece of rich text. */
export const BLANK_RE = /\{\{(\d+)\}\}/g;

export function blanksIn(text: string): number[] {
  return [...text.matchAll(BLANK_RE)].map((m) => Number(m[1]));
}

export type AnyTest = IeltsTest | PublicIeltsTest;
