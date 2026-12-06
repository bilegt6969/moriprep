/**
 * Per-lesson progress: which parts are finished, XP earned and answer
 * accuracy. Pure functions so the rules are testable; the React provider
 * in components/lessons/lesson-progress.tsx owns side effects.
 */

export const PART_XP = 10;
export const ANSWER_XP = 2;

export interface LessonProgress {
  version: 1;
  done: string[];
  xp: number;
  correct: number;
  attempts: number;
  startedAt: number;
  finishedAt?: number;
}

export const progressKey = (slug: string) => `mori.lessonProgress.v1:${slug}`;

export const emptyProgress = (now = Date.now()): LessonProgress => ({
  version: 1,
  done: [],
  xp: 0,
  correct: 0,
  attempts: 0,
  startedAt: now,
});

/** Mark a part done. Returns the same object when it was already done. */
export function completePart(p: LessonProgress, partId: string, xp = PART_XP): LessonProgress {
  if (p.done.includes(partId)) return p;
  return { ...p, done: [...p.done, partId], xp: p.xp + xp };
}

/** Record one answer to a check question. Correct answers earn a little XP. */
export function recordAnswer(p: LessonProgress, correct: boolean): LessonProgress {
  return {
    ...p,
    attempts: p.attempts + 1,
    correct: p.correct + (correct ? 1 : 0),
    xp: p.xp + (correct ? ANSWER_XP : 0),
  };
}

export const isFinished = (p: LessonProgress, challengeIds: string[]) =>
  challengeIds.length > 0 && challengeIds.every((id) => p.done.includes(id));

export const accuracy = (p: LessonProgress) =>
  p.attempts === 0 ? null : Math.round((p.correct / p.attempts) * 100);

function isProgress(v: unknown): v is LessonProgress {
  if (!v || typeof v !== "object") return false;
  const p = v as Partial<LessonProgress>;
  return (
    p.version === 1 &&
    Array.isArray(p.done) &&
    p.done.every((d) => typeof d === "string") &&
    typeof p.xp === "number" &&
    typeof p.correct === "number" &&
    typeof p.attempts === "number" &&
    typeof p.startedAt === "number"
  );
}

export function readProgress(
  storage: Pick<Storage, "getItem"> | undefined,
  slug: string,
): LessonProgress | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(progressKey(slug));
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    return isProgress(v) ? v : null;
  } catch {
    return null;
  }
}

export function writeProgress(
  storage: Pick<Storage, "setItem"> | undefined,
  slug: string,
  p: LessonProgress,
) {
  if (!storage) return;
  try {
    storage.setItem(progressKey(slug), JSON.stringify(p));
  } catch {
    // Storage blocked: progress lives in memory for this visit.
  }
}
