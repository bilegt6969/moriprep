/**
 * Marking typed and lettered IELTS answers against keys written in the
 * notation used by official answer keys:
 *
 *   "film/ movie"         `/` separates alternatives ("\/" for a literal slash)
 *   "film OR movie"       upper-case OR also separates alternatives
 *   "weekend(s)"          brackets mark optional letters ("weekend", "weekends")
 *   "(small) tasks"       ...or optional words ("tasks", "small tasks")
 *   "C (in any order)"    marker notes, ignored when marking
 *
 * Marking is case-insensitive and ignores curly quotes, trailing punctuation,
 * extra spaces, and hyphen-vs-space ("well-known" = "well known").
 */

import type { WordLimit } from "@/types/ielts";

const NOTE_RE = /\((?:in\s+)?(?:any|either)\s+order\)/gi;
const MAX_OPTIONAL_GROUPS = 6;

/** Canonical form used for comparison. */
export function normalizeAnswer(value: string): string {
  return (
    String(value ?? "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[‘’‛′]/g, "'")
      .replace(/[“”‟″]/g, '"')
      .replace(/[‐-―]/g, "-")
      // Surrounding quotes, spaces and trailing punctuation, in any mix.
      .replace(/^["'\s]+|["'\s.,;:!?]+$/g, "")
      .replace(/\s*-\s*/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

/** The key without marker notes such as "(in any order)". For display too. */
export function stripKeyNotes(key: string): string {
  return String(key ?? "")
    .replace(NOTE_RE, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Split on unescaped "/" and on " OR ", then unescape "\/". */
export function splitAlternatives(key: string): string[] {
  return key
    .split(/(?<!\\)\/|\s+OR\s+/)
    .map((part) => part.replace(/\\\//g, "/").trim())
    .filter(Boolean);
}

/**
 * Every reading of a key with optional brackets taken and left out. Text is
 * joined with no extra space, so "weekend(s)" gives "weekends" and
 * "(small) tasks" gives " tasks" (spaces are collapsed later).
 */
export function expandOptional(text: string): string[] {
  const groups = text.match(/\([^()]*\)/g)?.length ?? 0;
  if (groups > MAX_OPTIONAL_GROUPS) return [text.replace(/[()]/g, "")];

  const expand = (s: string): string[] => {
    const m = /\(([^()]*)\)/.exec(s);
    if (!m) return [s];
    const before = s.slice(0, m.index);
    const after = s.slice(m.index + m[0].length);
    return [...expand(before + after), ...expand(before + m[1] + after)];
  };
  return expand(text);
}

/** All normalized strings a key accepts. */
export function acceptableAnswers(key: string): string[] {
  const out = new Set<string>();
  for (const alt of splitAlternatives(stripKeyNotes(key))) {
    for (const form of expandOptional(alt)) {
      const n = normalizeAnswer(form);
      if (n) out.add(n);
    }
  }
  return [...out];
}

export function answerMatches(given: string, key: string): boolean {
  const g = normalizeAnswer(given);
  if (!g) return false;
  return acceptableAnswers(key).includes(g);
}

/** Words and numbers in an answer, the way IELTS counts them. */
export function countAnswerParts(answer: string): {
  words: number;
  numbers: number;
} {
  // Split the raw text on spaces so a hyphenated word stays one word.
  const tokens = String(answer ?? "")
    .normalize("NFKC")
    .trim()
    .split(/\s+/)
    .filter((t) => t && !/^[-‐-―.,;:!?]+$/.test(t));
  const numbers = tokens.filter((t) => /\d/.test(t)).length;
  return { words: tokens.length - numbers, numbers };
}

/**
 * True when an answer breaks the instruction ("NO MORE THAN TWO WORDS",
 * "ONE WORD AND/OR A NUMBER"). On the real test that answer scores zero.
 */
export function exceedsWordLimit(answer: string, limit: WordLimit): boolean {
  const { words, numbers } = countAnswerParts(answer);
  if (limit.allowNumber) return words > limit.words || numbers > 1;
  return words + numbers > limit.words;
}
