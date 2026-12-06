/**
 * Daily Mix session persistence.
 *
 * A day's mix is saved in localStorage so a reload, an accidental "Exit" or
 * switching devices tabs doesn't throw away progress or deal 20 new
 * questions. Only question ids and results are stored, never question text.
 */

export type DailySection = "Reading & Writing" | "Math";

export interface DailyResult {
  answer: string;
  isCorrect: boolean;
  /** Milliseconds spent before checking. */
  timeMs: number;
}

export interface SavedDailySession {
  version: 1;
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
  items: { section: DailySection; id: string }[];
  results: Record<string, DailyResult>;
  index: number;
  startedAt: number;
  finishedAt?: number;
  /** Identifies one custom mix, so a new setup never resumes an old one. */
  tag?: string;
}

export const DAILY_STORAGE_KEY = "mori.dailyMix.v1";
export const CUSTOM_MIX_STORAGE_KEY = "mori.customMix.v1";

export const dayKey = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

export const itemKey = (section: DailySection, id: string) => `${section}:${id}`;

function isSession(value: unknown): value is SavedDailySession {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<SavedDailySession>;
  return (
    v.version === 1 &&
    typeof v.day === "string" &&
    Array.isArray(v.items) &&
    v.items.every(
      (i) =>
        i &&
        (i.section === "Reading & Writing" || i.section === "Math") &&
        typeof i.id === "string",
    ) &&
    typeof v.results === "object" &&
    v.results !== null &&
    typeof v.index === "number" &&
    typeof v.startedAt === "number"
  );
}

/** Today's saved session, or null if there is none or it's from another day. */
export function readDailySession(
  storage: Pick<Storage, "getItem"> | undefined,
  today: string = dayKey(),
  key: string = DAILY_STORAGE_KEY,
  tag?: string,
): SavedDailySession | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isSession(parsed) || parsed.day !== today) return null;
    if ((parsed.tag ?? undefined) !== tag) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeDailySession(
  storage: Pick<Storage, "setItem"> | undefined,
  session: SavedDailySession,
  key: string = DAILY_STORAGE_KEY,
): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(session));
  } catch {
    // Storage full or blocked (private mode): the session still works in memory.
  }
}

/** First question without a result, or items.length when all are answered. */
export function firstUnanswered(
  items: SavedDailySession["items"],
  results: SavedDailySession["results"],
): number {
  const i = items.findIndex((it) => !results[itemKey(it.section, it.id)]);
  return i === -1 ? items.length : i;
}
