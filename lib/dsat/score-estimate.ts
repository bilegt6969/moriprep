/**
 * Rough SAT section score estimate from practice answers.
 *
 * Uses each question's first attempt (later attempts are practice, not a
 * measurement), the question's difficulty, and the existing IRT (3PL, EAP)
 * ability estimator. Ability is mapped onto the 200-800 section scale with
 * 500 + 100 x theta. It's a practice signal, not an official score.
 */
import {
  DEFAULT_PARAMETERS,
  estimateAbilityEAP,
  type QuestionResponse,
} from "@/lib/irt/ability-estimator";

export type EstimateSection = "Reading and Writing" | "Math";

export interface ScoredResponse {
  questionId: string;
  section: EstimateSection;
  difficulty: "Easy" | "Medium" | "Hard" | null;
  /** Typed answer: no guessing floor. */
  isSpr?: boolean;
  isCorrect: boolean;
  answeredAt: Date;
}

export interface SectionEstimate {
  score: number;
  low: number;
  high: number;
  answered: number;
}

export interface ScoreEstimate {
  rw: SectionEstimate | null;
  math: SectionEstimate | null;
  total: { score: number; low: number; high: number } | null;
}

export interface WeeklyEstimate {
  /** Last day of the week (local), YYYY-MM-DD. */
  weekEnding: string;
  rw: number | null;
  math: number | null;
  total: number | null;
}

/** Fewer answers than this in a section and we don't guess a score. */
export const MIN_ANSWERS_FOR_ESTIMATE = 12;

const SCALE_MEAN = 500;
const SCALE_SD = 100;

const clampScore = (n: number) =>
  Math.min(800, Math.max(200, Math.round(n / 10) * 10));

export function estimateSection(
  responses: ScoredResponse[],
): SectionEstimate | null {
  const rated = responses.filter((r) => r.difficulty);
  if (rated.length < MIN_ANSWERS_FOR_ESTIMATE) return null;

  const irt: QuestionResponse[] = rated.map((r) => {
    const base = DEFAULT_PARAMETERS[r.difficulty as string];
    return {
      questionId: r.questionId,
      correct: r.isCorrect,
      parameters: r.isSpr ? { ...base, c: 0 } : base,
    };
  });

  const { theta, standardError } = estimateAbilityEAP(irt, 4, 81);
  if (!Number.isFinite(theta)) return null;
  const margin = 1.96 * standardError * SCALE_SD;
  const center = SCALE_MEAN + SCALE_SD * theta;
  return {
    score: clampScore(center),
    low: clampScore(center - margin),
    high: clampScore(center + margin),
    answered: rated.length,
  };
}

export function estimateScore(responses: ScoredResponse[]): ScoreEstimate {
  const rw = estimateSection(
    responses.filter((r) => r.section === "Reading and Writing"),
  );
  const math = estimateSection(responses.filter((r) => r.section === "Math"));
  return {
    rw,
    math,
    total:
      rw && math
        ? {
            score: rw.score + math.score,
            low: rw.low + math.low,
            high: rw.high + math.high,
          }
        : null,
  };
}

const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

/**
 * The estimate as it stood at the end of each of the last `weeks` weeks
 * (cumulative), oldest first, for a trend line.
 */
export function weeklyEstimates(
  responses: ScoredResponse[],
  weeks = 6,
  now: Date = new Date(),
): WeeklyEstimate[] {
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  const out: WeeklyEstimate[] = [];
  for (let w = weeks - 1; w >= 0; w -= 1) {
    const end = new Date(endOfToday);
    end.setDate(end.getDate() - 7 * w);
    const upTo = responses.filter(
      (r) => r.answeredAt.getTime() <= end.getTime(),
    );
    const e = estimateScore(upTo);
    out.push({
      weekEnding: localDay(end),
      rw: e.rw?.score ?? null,
      math: e.math?.score ?? null,
      total: e.total?.score ?? null,
    });
  }
  return out;
}
