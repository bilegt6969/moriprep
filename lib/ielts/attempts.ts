import type {
  IeltsModule,
  IeltsResponses,
  QuestionResult,
} from "@/types/ielts";

/**
 * IELTS attempts and in-progress drafts, kept in localStorage like the SAT
 * attempts in lib/test-attempts.ts. Swap these functions for Firestore calls
 * to sync across devices; the components only use this API.
 */

export interface IeltsAttempt {
  id: string;
  testId: string;
  module: IeltsModule;
  volume: number;
  testNo: number;
  title: string;
  /** ISO time the attempt was submitted. */
  date: string;
  durationSec: number;
  responses: IeltsResponses;
  /** Reading and listening only. */
  score?: number;
  total?: number;
  band?: number;
  bandScaled?: boolean;
  results?: Record<string, QuestionResult>;
  /** Writing only: section id -> essay. */
  essays?: Record<string, string>;
}

export interface IeltsDraft {
  testId: string;
  /** Epoch ms when the timer started. */
  startedAt: number;
  responses: IeltsResponses;
  essays: Record<string, string>;
}

const MAX_ATTEMPTS = 30;
const attemptsKey = (uid?: string | null) => `ieltsAttempts:${uid || "guest"}`;
const draftKey = (testId: string, uid?: string | null) =>
  `ieltsDraft:${uid || "guest"}:${testId}`;

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Newest first. */
export function loadIeltsAttempts(uid?: string | null): IeltsAttempt[] {
  const list = read<IeltsAttempt[]>(attemptsKey(uid), []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => +new Date(b.date) - +new Date(a.date));
}

export function saveIeltsAttempt(
  attempt: IeltsAttempt,
  uid?: string | null,
): boolean {
  if (typeof window === "undefined") return false;
  let list = [
    attempt,
    ...loadIeltsAttempts(uid).filter((a) => a.id !== attempt.id),
  ].slice(0, MAX_ATTEMPTS);
  // When storage is full, drop the oldest attempts until it fits.
  while (list.length > 0) {
    try {
      window.localStorage.setItem(attemptsKey(uid), JSON.stringify(list));
      return true;
    } catch {
      if (list.length === 1) return false;
      list = list.slice(0, -1);
    }
  }
  return false;
}

/** The newest attempt for each test id. */
export function latestAttempts(
  list: IeltsAttempt[],
): Map<string, IeltsAttempt> {
  const out = new Map<string, IeltsAttempt>();
  for (const a of list) {
    const prev = out.get(a.testId);
    if (!prev || +new Date(a.date) > +new Date(prev.date)) out.set(a.testId, a);
  }
  return out;
}

export function loadDraft(
  testId: string,
  uid?: string | null,
): IeltsDraft | null {
  const d = read<IeltsDraft | null>(draftKey(testId, uid), null);
  return d && d.testId === testId && typeof d.startedAt === "number" ? d : null;
}

export function saveDraft(draft: IeltsDraft, uid?: string | null) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      draftKey(draft.testId, uid),
      JSON.stringify(draft),
    );
  } catch {
    // A full quota only costs the draft; the attempt itself saves separately.
  }
}

export function clearDraft(testId: string, uid?: string | null) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(draftKey(testId, uid));
}

export function newIeltsAttemptId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Seconds left on a timer that started at `startedAt`. */
export function secondsLeft(
  startedAt: number,
  durationMin: number,
  now = Date.now(),
): number {
  return Math.max(
    0,
    Math.round((startedAt + durationMin * 60_000 - now) / 1000),
  );
}
