/**
 * Mistake notebook: every question you've missed, scheduled for review.
 *
 * A question enters the notebook the first time it's answered wrong. After a
 * miss it's due right away; each correct retry since the last miss pushes the
 * next review further out, and three correct retries in a row graduate it.
 * Another miss sends it back to "due now".
 */
import { mathDomains } from "@/lib/dsat/math-domain-skills";
import { toDate } from "@/lib/streak";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Days to wait after the 1st and 2nd correct retry since the last miss. */
export const REVIEW_INTERVALS_DAYS = [1, 4] as const;
/** Correct retries in a row (since the last miss) that graduate a question. */
export const MASTERY_STREAK = 3;

export type ReviewStatus = "due" | "upcoming" | "mastered";
export type ReviewSection = "rw" | "math";

export interface ReviewProgressRecord {
  questionId?: string;
  domain?: string | null;
  skill?: string | null;
  attempts?: { isCorrect?: boolean; attemptedAt?: unknown }[];
}

export interface ReviewItem {
  questionId: string;
  section: ReviewSection;
  domain: string | null;
  skill: string | null;
  timesWrong: number;
  /** Correct retries in a row since the last miss. */
  streak: number;
  lastAttemptAt: Date;
  /** When it's next worth reviewing; null once mastered. */
  dueAt: Date | null;
  status: ReviewStatus;
}

export interface ReviewQueue {
  due: ReviewItem[];
  upcoming: ReviewItem[];
  mastered: ReviewItem[];
}

const MATH_DOMAINS = new Set(mathDomains);

export function sectionForDomain(domain?: string | null): ReviewSection {
  if (!domain) return "rw";
  return MATH_DOMAINS.has(domain) ||
    /math|algebra|geometry|data analysis/i.test(domain)
    ? "math"
    : "rw";
}

export function reviewItemFor(
  record: ReviewProgressRecord,
  now: Date = new Date(),
): ReviewItem | null {
  if (!record.questionId) return null;

  const attempts = (record.attempts ?? [])
    .map((a, index) => ({
      isCorrect: a?.isCorrect === true,
      at: toDate(a?.attemptedAt as never),
      index,
    }))
    // Attempts without a usable date keep their stored order at the start.
    .sort(
      (a, b) =>
        (a.at?.getTime() ?? -Infinity) - (b.at?.getTime() ?? -Infinity) ||
        a.index - b.index,
    );

  const timesWrong = attempts.filter((a) => !a.isCorrect).length;
  if (timesWrong === 0) return null;

  let lastMiss = -1;
  attempts.forEach((a, i) => {
    if (!a.isCorrect) lastMiss = i;
  });
  const streak = attempts.length - 1 - lastMiss;
  const last = attempts[attempts.length - 1];
  const lastAttemptAt = last.at ?? now;

  let status: ReviewStatus;
  let dueAt: Date | null;
  if (streak >= MASTERY_STREAK) {
    status = "mastered";
    dueAt = null;
  } else if (streak === 0) {
    status = "due";
    dueAt = lastAttemptAt;
  } else {
    dueAt = new Date(
      lastAttemptAt.getTime() + REVIEW_INTERVALS_DAYS[streak - 1] * DAY_MS,
    );
    status = dueAt.getTime() <= now.getTime() ? "due" : "upcoming";
  }

  return {
    questionId: record.questionId,
    section: sectionForDomain(record.domain),
    domain: record.domain ?? null,
    skill: record.skill ?? null,
    timesWrong,
    streak,
    lastAttemptAt,
    dueAt,
    status,
  };
}

export function buildReviewQueue(
  progress: ReviewProgressRecord[],
  now: Date = new Date(),
): ReviewQueue {
  const queue: ReviewQueue = { due: [], upcoming: [], mastered: [] };
  for (const record of progress) {
    const item = reviewItemFor(record, now);
    if (item) queue[item.status].push(item);
  }
  // Due: most-missed first, then the longest-waiting.
  queue.due.sort(
    (a, b) =>
      b.timesWrong - a.timesWrong ||
      (a.dueAt?.getTime() ?? 0) - (b.dueAt?.getTime() ?? 0),
  );
  queue.upcoming.sort(
    (a, b) => (a.dueAt?.getTime() ?? 0) - (b.dueAt?.getTime() ?? 0),
  );
  queue.mastered.sort(
    (a, b) => b.lastAttemptAt.getTime() - a.lastAttemptAt.getTime(),
  );
  return queue;
}

/** Deep link that opens one question in the right practice page. */
export function reviewHref(item: Pick<ReviewItem, "questionId" | "section">) {
  const page = item.section === "math" ? "math" : "rw";
  return `/question-rush/${page}?question_id=${encodeURIComponent(item.questionId)}`;
}

/**
 * One Reading & Writing session that serves the due questions first
 * (the RW page supports a `priority` list). Null when nothing RW is due.
 */
export function rwReviewSessionHref(items: ReviewItem[], max = 20) {
  const ids = items
    .filter((i) => i.section === "rw")
    .slice(0, max)
    .map((i) => i.questionId);
  if (ids.length === 0) return null;
  const domains = [
    ...new Set(
      items
        .filter((i) => i.section === "rw" && i.domain)
        .map((i) => i.domain as string),
    ),
  ];
  const params = new URLSearchParams();
  params.set("priority", ids.join(","));
  if (domains.length) params.set("domains", domains.join(","));
  return `/question-rush/rw?${params.toString()}`;
}
