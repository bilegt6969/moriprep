/**
 * What a learner's own attempts say, by domain and skill: accuracy, pacing,
 * and how this week compares with last week. Everything here is measured from
 * saved attempts. Where there isn't enough to compare, the answer is null
 * rather than a guess.
 */
import { allPlanSkills, type PlanSection } from "@/lib/dsat/study-plan";
import { toDate } from "@/lib/streak";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Answers needed in each week before we call a change real. */
export const MIN_WEEKLY_ANSWERS = 5;

export interface ProgressRecord {
  domain?: string | null;
  skill?: string | null;
  attempts?:
    | {
        isCorrect?: boolean;
        timeSpent?: number;
        attemptedAt?: string | number | Date | null;
      }[]
    | null;
}

export interface Tally {
  answered: number;
  /** 0..100 on the latest attempt at each question; null when untouched. */
  accuracy: number | null;
  /** Average time on the latest attempt, ms; null when no times were saved. */
  avgMs: number | null;
}

export interface SkillSummary extends Tally {
  skill: string;
}

export interface DomainSummary extends Tally {
  section: PlanSection;
  domain: string;
  /** Accuracy points, last 7 days against the 7 before; null when unknown. */
  change: number | null;
  skills: SkillSummary[];
}

export interface DaySummary {
  date: Date;
  count: number;
  right: number;
}

const key = (s?: string | null) =>
  (s ?? "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z]+/g, " ")
    .trim()
    // The bank says "Convention"; College Board says "Conventions".
    .replace(/conventions$/, "convention");

/**
 * Math practice saves whole seconds and the other screens save milliseconds.
 * Nobody answers in under a second, so anything below 1000 is seconds.
 */
export function attemptMs(timeSpent?: number): number | null {
  if (typeof timeSpent !== "number" || !Number.isFinite(timeSpent) || timeSpent <= 0) return null;
  return timeSpent < 1000 ? timeSpent * 1000 : timeSpent;
}

export function formatMs(ms: number | null): string | null {
  if (ms === null) return null;
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

class Counter {
  answered = 0;
  right = 0;
  timed = 0;
  ms = 0;
  add(ok: boolean, ms: number | null) {
    this.answered += 1;
    if (ok) this.right += 1;
    if (ms !== null) {
      this.timed += 1;
      this.ms += ms;
    }
  }
  tally(): Tally {
    return {
      answered: this.answered,
      accuracy: this.answered ? Math.round((this.right / this.answered) * 100) : null,
      avgMs: this.timed ? this.ms / this.timed : null,
    };
  }
}

/** All eight official domains, in test order, each with its official skills. */
export function summarizeDomains(records: ProgressRecord[], now: Date = new Date()): DomainSummary[] {
  const official = allPlanSkills();
  const domainOfSkill = new Map(official.map((s) => [key(s.skill), key(s.domain)]));

  const domains = new Map<
    string,
    {
      section: PlanSection;
      domain: string;
      all: Counter;
      week: Counter;
      before: Counter;
      skills: Map<string, { skill: string; all: Counter }>;
    }
  >();
  for (const s of official) {
    const k = key(s.domain);
    if (!domains.has(k)) {
      domains.set(k, {
        section: s.section,
        domain: s.domain,
        all: new Counter(),
        week: new Counter(),
        before: new Counter(),
        skills: new Map(),
      });
    }
    domains.get(k)!.skills.set(key(s.skill), { skill: s.skill, all: new Counter() });
  }

  for (const r of records) {
    const attempts = r.attempts ?? [];
    const last = attempts[attempts.length - 1];
    if (!last) continue;
    const skillKey = key(r.skill);
    const d = domains.get(key(r.domain)) ?? domains.get(domainOfSkill.get(skillKey) ?? "");
    if (!d) continue;

    d.all.add(!!last.isCorrect, attemptMs(last.timeSpent));
    d.skills.get(skillKey)?.all.add(!!last.isCorrect, attemptMs(last.timeSpent));

    for (const a of attempts) {
      const at = toDate(a.attemptedAt);
      if (!at) continue;
      const age = now.getTime() - at.getTime();
      if (age < 0 || age >= 14 * DAY_MS) continue;
      (age < 7 * DAY_MS ? d.week : d.before).add(!!a.isCorrect, null);
    }
  }

  return [...domains.values()].map((d) => {
    const week = d.week.tally();
    const before = d.before.tally();
    const enough = week.answered >= MIN_WEEKLY_ANSWERS && before.answered >= MIN_WEEKLY_ANSWERS;
    return {
      section: d.section,
      domain: d.domain,
      ...d.all.tally(),
      change: enough ? week.accuracy! - before.accuracy! : null,
      skills: [...d.skills.values()].map((s) => ({ skill: s.skill, ...s.all.tally() })),
    };
  });
}

/** Answers per local day, oldest first, ending today. */
export function summarizeDays(records: ProgressRecord[], length = 30, now: Date = new Date()): DaySummary[] {
  const days = Array.from({ length }, (_, i) => ({
    date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - (length - 1 - i)),
    count: 0,
    right: 0,
  }));
  const at = new Map(days.map((d) => [d.date.toDateString(), d]));
  for (const r of records) {
    for (const a of r.attempts ?? []) {
      const day = at.get(toDate(a.attemptedAt)?.toDateString() ?? "");
      if (!day) continue;
      day.count += 1;
      if (a.isCorrect) day.right += 1;
    }
  }
  return days;
}
