/**
 * One student's week in plain numbers, for the weekly email and the parent
 * page. Counts answers only: it does not look at time spent.
 */
import { toDate } from "@/lib/streak";

const DAY_MS = 24 * 60 * 60 * 1000;
export const SUMMARY_TIME_ZONE = "Asia/Ulaanbaatar";
/** Fewer answers than this in a topic say nothing about it. */
const MIN_TOPIC_ANSWERS = 5;

export interface AnswerRecord {
  domain?: string | null;
  isCorrect?: boolean;
  timestamp?: unknown;
}

export interface WeekSummary {
  /** Answers in the last 7 days, and in the 7 days before. */
  answered: number;
  answeredBefore: number;
  /** 0..100 this week; null when nothing was answered. */
  accuracy: number | null;
  activeDays: number;
  streak: number;
  weakest: { domain: string; accuracy: number } | null;
  daysToTest: number | null;
  /** Oldest first, ending today. */
  days: { key: string; count: number }[];
}

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: SUMMARY_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
/** "2026-12-31" on the student's calendar, not the server's. */
export const dayKey = (d: Date) => dayFormat.format(d);
const keyToDay = (key: string) => Date.parse(`${key}T00:00:00Z`) / DAY_MS;

export function daysToNextTest(dates: unknown, now: Date): number | null {
  if (!Array.isArray(dates)) return null;
  const today = keyToDay(dayKey(now));
  const ahead = dates
    .map((d) => toDate(d))
    .filter((d): d is Date => d !== null)
    .map((d) => keyToDay(dayKey(d)) - today)
    .filter((n) => n >= 0);
  return ahead.length ? Math.min(...ahead) : null;
}

export function summarizeWeek(
  answers: AnswerRecord[],
  testDates: unknown,
  now: Date = new Date(),
): WeekSummary {
  const today = keyToDay(dayKey(now));
  const perDay = new Map<number, number>();
  const topics = new Map<string, { n: number; right: number }>();
  let answered = 0;
  let answeredBefore = 0;
  let right = 0;

  for (const a of answers) {
    const at = toDate(a.timestamp as never);
    if (!at) continue;
    const day = keyToDay(dayKey(at));
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
    const age = today - day;
    if (age >= 0 && age < 7) {
      answered += 1;
      if (a.isCorrect) right += 1;
    } else if (age >= 7 && age < 14) {
      answeredBefore += 1;
    }
    // A topic needs more than a week of answers to judge fairly.
    if (a.domain && age >= 0 && age < 28) {
      const t = topics.get(a.domain) ?? { n: 0, right: 0 };
      t.n += 1;
      if (a.isCorrect) t.right += 1;
      topics.set(a.domain, t);
    }
  }

  const ranked = [...topics]
    .filter(([, t]) => t.n >= MIN_TOPIC_ANSWERS)
    .map(([domain, t]) => ({ domain, accuracy: Math.round((t.right / t.n) * 100) }))
    .sort((a, b) => a.accuracy - b.accuracy);

  // Nothing yet today doesn't break a streak that ran through yesterday.
  let cursor = perDay.has(today) ? today : today - 1;
  let streak = 0;
  while (perDay.has(cursor)) {
    streak += 1;
    cursor -= 1;
  }

  const days = Array.from({ length: 7 }, (_, i) => {
    const day = today - 6 + i;
    return {
      key: new Date(day * DAY_MS).toISOString().slice(0, 10),
      count: perDay.get(day) ?? 0,
    };
  });

  return {
    answered,
    answeredBefore,
    accuracy: answered ? Math.round((right / answered) * 100) : null,
    activeDays: days.filter((d) => d.count > 0).length,
    streak,
    weakest: ranked[0] && ranked[0].accuracy < 100 ? ranked[0] : null,
    daysToTest: daysToNextTest(testDates, now),
    days,
  };
}

/** A parent page or email greets by first name only. */
export function firstName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  return name.trim().split(/\s+/)[0]?.slice(0, 40) || null;
}
