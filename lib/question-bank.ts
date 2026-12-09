/**
 * Server-side answer key, used to grade answers instead of trusting the
 * browser's `isCorrect` (which anyone can fake to climb the leaderboard).
 *
 * Loads every question file under public/data once per server instance and
 * keeps only what grading and analytics need.
 */
import { isMathAnswerCorrect } from "@/lib/dsat/math-answer";
import { readFileSync } from "fs";
import path from "path";

export type BankSection = "Reading and Writing" | "Math";

export interface BankQuestion {
  id: string;
  section: BankSection;
  domain: string | null;
  skill: string | null;
  difficulty: "Easy" | "Medium" | "Hard" | null;
  /** Student-produced response (typed answer) rather than A-D. */
  isSpr: boolean;
  correctAnswer: string;
  acceptedAnswers: string[] | null;
}

const FILES = [
  "questions.json",
  "math_questions.json",
  "october_sat_rw_questions.json",
  "october_sat_math_questions.json",
] as const;

let bank: Map<string, BankQuestion> | null = null;

function asDifficulty(value: unknown): BankQuestion["difficulty"] {
  return value === "Easy" || value === "Medium" || value === "Hard"
    ? value
    : null;
}

function toBankQuestion(raw: any): BankQuestion | null {
  const id = raw?.question_id;
  if (typeof id !== "string" || raw?.correct_answer == null) return null;
  const isSpr =
    raw.question_type === "spr" ||
    raw.question_type === "student_produced_response";
  return {
    id,
    section: raw.test === "Math" ? "Math" : "Reading and Writing",
    domain: typeof raw.domain === "string" ? raw.domain : null,
    skill: typeof raw.skill === "string" ? raw.skill : null,
    difficulty: asDifficulty(raw.difficulty),
    isSpr,
    correctAnswer: String(raw.correct_answer),
    acceptedAnswers: Array.isArray(raw.accepted_answers)
      ? raw.accepted_answers.map(String)
      : null,
  };
}

function flatten(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.modules)) {
    return data.modules.flatMap((m: any) =>
      Array.isArray(m?.questions) ? m.questions : [],
    );
  }
  return [];
}

export function getQuestionBank(): Map<string, BankQuestion> {
  if (bank) return bank;
  const next = new Map<string, BankQuestion>();
  for (const file of FILES) {
    try {
      const filePath = path.join(process.cwd(), "public", "data", file);
      for (const raw of flatten(JSON.parse(readFileSync(filePath, "utf8")))) {
        const q = toBankQuestion(raw);
        if (q && !next.has(q.id)) next.set(q.id, q);
      }
    } catch (error) {
      console.error(`Question bank: could not load ${file}:`, error);
    }
  }
  bank = next;
  return bank;
}

/** For tests. */
export function setQuestionBankForTesting(
  questions: BankQuestion[] | null,
): void {
  bank = questions ? new Map(questions.map((q) => [q.id, q])) : null;
}

export function getBankQuestion(id: string): BankQuestion | undefined {
  return getQuestionBank().get(id);
}

/** Grades an answer against the key (letters for A-D, values for typed). */
export function gradeAnswer(
  question: BankQuestion,
  answer: string,
): boolean {
  const submitted = String(answer ?? "").trim();
  if (question.isSpr) {
    return isMathAnswerCorrect(
      submitted,
      question.correctAnswer,
      question.acceptedAnswers,
    );
  }
  return submitted.toUpperCase() === question.correctAnswer.trim().toUpperCase();
}
