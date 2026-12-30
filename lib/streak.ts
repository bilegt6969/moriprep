/**
 * Practice-streak helpers shared by the app shell and the overview.
 *
 * Answers come back from Firestore in no particular order, so the streak is
 * computed from the set of local calendar days that have activity, never from
 * the order of the array.
 */

type Stamp =
  | string
  | number
  | Date
  | { seconds: number }
  | { toDate: () => Date }
  | null
  | undefined;

export function toDate(value: Stamp): Date | null {
  if (value == null) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value === "object") {
    if ("toDate" in value && typeof value.toDate === "function") {
      return toDate(value.toDate());
    }
    if ("seconds" in value && typeof value.seconds === "number") {
      return new Date(value.seconds * 1000);
    }
    return null;
  }
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

const dayKey = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/**
 * Consecutive days with at least one answer, ending today. If nothing has
 * been answered yet today the streak still counts through yesterday, so it
 * doesn't reset to zero first thing in the morning.
 */
export function computeStreak(stamps: Stamp[], now: Date = new Date()): number {
  const days = new Set<number>();
  for (const s of stamps) {
    const d = toDate(s);
    if (d) days.add(dayKey(d));
  }
  if (days.size === 0) return 0;

  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(cursor.getTime())) cursor.setDate(cursor.getDate() - 1);

  let streak = 0;
  while (days.has(cursor.getTime())) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** The most consecutive days with at least one answer, at any time. */
export function computeLongestStreak(stamps: Stamp[]): number {
  const days = new Set<number>();
  for (const s of stamps) {
    const d = toDate(s);
    if (d) days.add(dayKey(d));
  }
  let longest = 0;
  for (const day of days) {
    const cursor = new Date(day);
    cursor.setDate(cursor.getDate() - 1);
    if (days.has(cursor.getTime())) continue; // not the first day of a run

    let run = 0;
    cursor.setDate(cursor.getDate() + 1);
    while (days.has(cursor.getTime())) {
      run += 1;
      cursor.setDate(cursor.getDate() + 1);
    }
    longest = Math.max(longest, run);
  }
  return longest;
}

/** Newest first; entries without a usable timestamp go last. */
export function sortByNewest<T>(items: T[], get: (item: T) => Stamp): T[] {
  return [...items].sort((a, b) => {
    const da = toDate(get(a))?.getTime() ?? -Infinity;
    const db = toDate(get(b))?.getTime() ?? -Infinity;
    return db - da;
  });
}
