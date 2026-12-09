/**
 * Countdown study plan: from the exam date and per-skill results, decide how
 * much to practice each day and which skills to work on.
 */
import { domainSkills } from "@/lib/dsat/domain-skills";
import { mathDomainSkills } from "@/lib/dsat/math-domain-skills";

const DAY_MS = 24 * 60 * 60 * 1000;

export type PlanSection = "rw" | "math";

export interface SkillStat {
  section: PlanSection;
  domain: string;
  skill: string;
  /** Distinct questions answered in this skill. */
  answered: number;
  /** First-attempt accuracy, 0..1; null when nothing answered. */
  accuracy: number | null;
}

export type PlanPhase = "build" | "strengthen" | "sharpen" | "final" | "open";

export interface PlanDay {
  date: Date;
  kind: "practice" | "test" | "rest";
  questions: number;
  focus: SkillStat[];
}

export interface StudyPlan {
  daysLeft: number | null;
  phase: PlanPhase;
  dailyQuestions: number;
  /** Weakest first. */
  focus: SkillStat[];
  week: PlanDay[];
}

/** Every official skill, so untouched skills show up as gaps. */
export function allPlanSkills(): Omit<SkillStat, "answered" | "accuracy">[] {
  return [
    ...Object.entries(domainSkills).flatMap(([domain, skills]) =>
      skills.map((skill) => ({ section: "rw" as const, domain, skill })),
    ),
    ...Object.entries(mathDomainSkills).flatMap(([domain, skills]) =>
      skills.map((skill) => ({ section: "math" as const, domain, skill })),
    ),
  ];
}

export function daysUntil(exam: Date, now: Date = new Date()): number {
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const b = new Date(exam.getFullYear(), exam.getMonth(), exam.getDate());
  return Math.round((b.getTime() - a.getTime()) / DAY_MS);
}

export function phaseFor(daysLeft: number | null): PlanPhase {
  if (daysLeft === null || daysLeft < 0) return "open";
  if (daysLeft <= 7) return "final";
  if (daysLeft <= 21) return "sharpen";
  if (daysLeft <= 60) return "strengthen";
  return "build";
}

const DAILY_BY_PHASE: Record<PlanPhase, number> = {
  build: 20,
  strengthen: 30,
  sharpen: 40,
  final: 15,
  open: 20,
};

/**
 * Priority of a skill: untried skills and low accuracy come first; a skill
 * with only a couple of answers is treated as half-known.
 */
export function weakness(s: SkillStat): number {
  // Untried sits between a clear weakness (~30%) and a middling skill (~50%).
  if (s.answered === 0 || s.accuracy === null) return 0.6;
  const confidence = Math.min(1, s.answered / 8);
  return (1 - s.accuracy) * confidence + 0.5 * (1 - confidence);
}

export function rankWeakest(skills: SkillStat[]): SkillStat[] {
  return [...skills].sort(
    (a, b) =>
      weakness(b) - weakness(a) ||
      a.answered - b.answered ||
      a.skill.localeCompare(b.skill),
  );
}

export function buildStudyPlan({
  examDate,
  skills,
  dailyGoal,
  now = new Date(),
}: {
  examDate: Date | null;
  skills: SkillStat[];
  /** The learner's own daily goal, used when there's no exam date. */
  dailyGoal?: number | null;
  now?: Date;
}): StudyPlan {
  const daysLeft = examDate ? daysUntil(examDate, now) : null;
  const phase = phaseFor(daysLeft);
  const dailyQuestions =
    phase === "open" && dailyGoal && dailyGoal > 0
      ? Math.min(100, Math.round(dailyGoal))
      : DAILY_BY_PHASE[phase];

  const ranked = rankWeakest(skills);
  // Alternate sections so a day never becomes all-RW or all-Math.
  const rw = ranked.filter((s) => s.section === "rw");
  const math = ranked.filter((s) => s.section === "math");
  const interleaved: SkillStat[] = [];
  for (let i = 0; i < Math.max(rw.length, math.length); i += 1) {
    if (rw[i]) interleaved.push(rw[i]);
    if (math[i]) interleaved.push(math[i]);
  }
  const focus = interleaved.slice(0, 6);

  const week: PlanDay[] = [];
  const pool = interleaved.slice(0, 12);
  for (let i = 0; i < 7; i += 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const left = daysLeft === null ? null : daysLeft - i;

    if (left !== null && left < 0) break;
    if (left === 0) {
      week.push({ date, kind: "rest", questions: 0, focus: [] });
      continue;
    }
    if (left === 1) {
      // Day before the exam: light review only.
      week.push({ date, kind: "practice", questions: 10, focus: pool.slice(0, 2) });
      continue;
    }
    // A weekly full practice test (Saturdays) once the exam is in sight.
    if (
      left !== null &&
      left >= 3 &&
      left <= 90 &&
      date.getDay() === 6
    ) {
      week.push({ date, kind: "test", questions: 98, focus: [] });
      continue;
    }

    const start = (i * 2) % Math.max(1, pool.length);
    const dayFocus = [pool[start], pool[(start + 1) % pool.length]].filter(
      (s, idx, arr): s is SkillStat => !!s && arr.indexOf(s) === idx,
    );
    week.push({ date, kind: "practice", questions: dailyQuestions, focus: dayFocus });
  }

  return { daysLeft, phase, dailyQuestions, focus, week };
}

/** Practice link filtered to one skill. */
export function skillPracticeHref(s: Pick<SkillStat, "section" | "domain" | "skill">) {
  const params = new URLSearchParams();
  params.set("domains", s.domain);
  params.set("skills", s.skill);
  return `/question-rush/${s.section === "math" ? "math" : "rw"}?${params.toString()}`;
}
