import type {
  GradeResult,
  IeltsResponses,
  IeltsTest,
  QuestionResult,
} from "@/types/ielts";
import {
  answerMatches,
  exceedsWordLimit,
  normalizeAnswer,
  stripKeyNotes,
} from "./answer-match";
import { bandFor } from "./band-score";
import { eachQuestion } from "./structure";

const given = (responses: IeltsResponses, n: number) => {
  const v = responses[String(n)];
  return typeof v === "string" ? v.trim() : "";
};

/**
 * Mark a reading or listening test. Runs on the server: the full test,
 * answer keys included, never goes to the browser.
 *
 * "Choose TWO letters" groups score one mark per correct letter, whichever
 * question number it was entered under, and a letter counts only once.
 */
export function gradeTest(
  test: IeltsTest,
  responses: IeltsResponses,
): GradeResult {
  if (test.module === "writing") {
    throw new Error("Writing tests are not auto-marked");
  }

  const results: Record<string, QuestionResult> = {};

  for (const section of test.sections) {
    for (const group of section.groups) {
      if (group.type === "mcq-multi") {
        const keys = group.questions.map((q) =>
          normalizeAnswer(stripKeyNotes(test.answers[q.n])),
        );
        const remaining = new Set(keys);
        const display = group.questions
          .map((q) => stripKeyNotes(test.answers[q.n]).toUpperCase())
          .sort()
          .join(", ");
        for (const q of group.questions) {
          const g = given(responses, q.n);
          const norm = normalizeAnswer(g);
          const correct = !!norm && remaining.has(norm);
          if (correct) remaining.delete(norm);
          results[q.n] = { correct, given: g, answer: display };
        }
        continue;
      }

      for (const q of group.questions) {
        const key = test.answers[q.n] ?? "";
        const g = given(responses, q.n);
        const typed =
          group.type === "completion" || group.type === "short-answer";
        const overLimit =
          typed &&
          !!g &&
          !!group.wordLimit &&
          exceedsWordLimit(g, group.wordLimit);
        const correct = !overLimit && answerMatches(g, key);
        results[q.n] = {
          correct,
          given: g,
          answer: stripKeyNotes(key),
          ...(overLimit ? { overLimit: true } : {}),
        };
      }
    }
  }

  const total = eachQuestion(test).length;
  const score = Object.values(results).filter((r) => r.correct).length;
  const b = bandFor(test.module, score, total);
  return {
    score,
    total,
    results,
    band: b?.band ?? null,
    bandBasis: b?.basis ?? null,
  };
}

const MAX_RESPONSE_LENGTH = 200;

/**
 * Accept only `{ "1": "answer", ... }` with known question numbers, so a bad
 * request can't make the marker do unbounded work.
 */
export function parseResponses(
  body: unknown,
  test: IeltsTest,
): { ok: true; responses: IeltsResponses } | { ok: false; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Body must be a JSON object" };
  }
  const raw = (body as { responses?: unknown }).responses;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "`responses` must be an object" };
  }
  const known = new Set(eachQuestion(test).map((q) => String(q.n)));
  const responses: IeltsResponses = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!known.has(k)) return { ok: false, error: `Unknown question ${k}` };
    if (typeof v !== "string")
      return { ok: false, error: `Answer to ${k} must be a string` };
    responses[k] = v.slice(0, MAX_RESPONSE_LENGTH);
  }
  return { ok: true, responses };
}
