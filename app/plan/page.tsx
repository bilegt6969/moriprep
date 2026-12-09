"use client";

import {
  MIN_ANSWERS_FOR_ESTIMATE,
  type ScoreEstimate,
  type SectionEstimate,
  type WeeklyEstimate,
} from "@/lib/dsat/score-estimate";
import {
  buildStudyPlan,
  skillPracticeHref,
  type PlanPhase,
  type SkillStat,
} from "@/lib/dsat/study-plan";
import { auth } from "@/lib/firebase";
import { getUserProfile } from "@/lib/user-api";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  HUES,
  MpBar,
  MpEmpty,
  MpIcon,
  MpPage,
  MpSection,
  Rise,
  SECTION_HUE,
} from "components/mp/kit";
import { CalendarDays, ClipboardCheck, Gauge, Target } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Insights = {
  estimate: ScoreEstimate;
  history: WeeklyEstimate[];
  skills: SkillStat[];
  answered: number;
};

type Profile = {
  satTestDates?: string[];
  goalScore?: number | string | null;
  dailyGoal?: number | string | null;
} | null;

const PHASE_COPY: Record<PlanPhase, { title: string; body: string }> = {
  build: {
    title: "Build the base.",
    body: "Plenty of time. Cover every skill and turn your weakest into strengths.",
  },
  strengthen: {
    title: "Strengthen weak spots.",
    body: "Most of your practice goes to the skills costing you the most points.",
  },
  sharpen: {
    title: "Sharpen and time it.",
    body: "More volume, a full practice test each Saturday, and attention to pacing.",
  },
  final: {
    title: "Final stretch.",
    body: "Keep it light: short review sessions, no cramming, and rest the day before.",
  },
  open: {
    title: "Your study plan.",
    body: "Add your SAT date and the plan will count down to it.",
  },
};

/** Next upcoming exam date (local noon), or null. */
function nextExamDate(dates?: string[]): Date | null {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const parsed = (dates ?? [])
    .map((s) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
      const d = m
        ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12)
        : new Date(s);
      return isNaN(d.getTime()) ? null : d;
    })
    .filter((d): d is Date => d !== null && d.getTime() >= today.getTime())
    .sort((a, b) => a.getTime() - b.getTime());
  return parsed[0] ?? null;
}

const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)}%`);
const toNumber = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

function SectionScore({
  label,
  hue,
  value,
}: {
  label: string;
  hue: keyof typeof HUES;
  value: SectionEstimate | null;
}) {
  return (
    <div className="px-4 py-3.5">
      <p className="text-[12px] text-[var(--mp-muted)]">{label}</p>
      {value ? (
        <>
          <p className="mt-0.5 text-[22px] font-semibold tabular-nums" style={{ color: HUES[hue].d }}>
            {value.score}
          </p>
          <p className="text-[12px] text-[var(--mp-muted)] tabular-nums">
            {value.low}–{value.high} · {value.answered} answered
          </p>
        </>
      ) : (
        <p className="mt-1 text-[13px] leading-snug text-[var(--mp-muted)]">
          Answer {MIN_ANSWERS_FOR_ESTIMATE}+ questions to unlock
        </p>
      )}
    </div>
  );
}

function Trend({ history }: { history: WeeklyEstimate[] }) {
  // Prefer the total; fall back to whichever section has data.
  const key: "total" | "rw" | "math" = history.some((h) => h.total !== null)
    ? "total"
    : history.some((h) => h.rw !== null)
      ? "rw"
      : "math";
  const values = history.map((h) => h[key]);
  if (values.every((v) => v === null)) return null;
  const [min, max] = key === "total" ? [400, 1600] : [200, 800];
  const label = key === "total" ? "Total" : key === "rw" ? "Reading & Writing" : "Math";
  return (
    <div className="mt-6">
      <p className="text-[12px] font-semibold text-[var(--mp-faint)]">{label}, last 6 weeks</p>
      <ol className="mt-3 grid h-28 grid-cols-6 items-end gap-2">
        {history.map((h, i) => {
          const v = h[key];
          const height = v === null ? 0 : Math.max(0.06, (v - min) / (max - min));
          const date = new Date(`${h.weekEnding}T12:00:00`);
          return (
            <li key={h.weekEnding} className="flex h-full flex-col items-center justify-end gap-1">
              <span className="text-[11px] font-semibold tabular-nums text-[var(--mp-muted)]">
                {v ?? ""}
              </span>
              <span
                className="w-full rounded-t-[8px]"
                style={{
                  height: `${height * 100}%`,
                  background: i === history.length - 1 ? HUES.purple.c : HUES.purple.t,
                }}
                aria-label={`Week ending ${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${v ?? "not enough data"}`}
              />
              <span className="text-[10.5px] text-[var(--mp-faint)]">
                {date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function StudyPlanPage() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [insights, setInsights] = useState<Insights | null>(null);
  const [profile, setProfile] = useState<Profile>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) {
      setUser(null);
      return;
    }
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const token = await user.getIdToken();
        const [res, prof] = await Promise.all([
          fetch("/api/user/study-insights", {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }),
          getUserProfile().catch(() => null),
        ]);
        const body = await res.json();
        if (!res.ok) throw new Error(body?.error || "Couldn't load your plan.");
        if (active) {
          setInsights(body);
          setProfile(prof);
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Couldn't load your plan.");
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const examDate = useMemo(() => nextExamDate(profile?.satTestDates), [profile]);
  const goal = toNumber(profile?.goalScore);
  const plan = useMemo(
    () =>
      insights
        ? buildStudyPlan({
            examDate,
            skills: insights.skills,
            dailyGoal: toNumber(profile?.dailyGoal),
          })
        : null,
    [insights, examDate, profile],
  );

  if (user === null) {
    return (
      <MpPage>
        <Rise className="mp-card mx-auto mt-10 max-w-lg text-center !p-10">
          <Image src="/character/student.png" alt="" width={120} height={120} className="mx-auto h-24 w-auto" />
          <h1 className="mp-h2 mt-5">Sign in for your study plan.</h1>
          <p className="mp-lede mx-auto mt-2 max-w-sm !text-[15px]">
            We&apos;ll estimate your score and plan each day up to your SAT.
          </p>
          <Link href="/sign-in?next=/plan" className="mp-btn mp-btn--ink mp-press mt-7">
            Sign in
          </Link>
        </Rise>
      </MpPage>
    );
  }

  if (error) {
    return (
      <MpPage>
        <div className="mp-card mt-10">
          <MpEmpty
            art="/character/tutor.png"
            title="We couldn't build your plan."
            body={error}
            action={
              <button type="button" onClick={() => window.location.reload()} className="mp-btn mp-btn--ink mp-btn--sm mp-press">
                Try again
              </button>
            }
          />
        </div>
      </MpPage>
    );
  }

  if (!insights || !plan) {
    return (
      <div className="mx-auto w-full max-w-[1120px] pt-6" aria-busy="true">
        <div className="h-14 w-full max-w-md animate-pulse rounded-2xl bg-[#f5f5f7]" />
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-[28px] bg-[#f5f5f7]" />
          ))}
        </div>
      </div>
    );
  }

  const { estimate, history } = insights;
  const phase = PHASE_COPY[plan.phase];
  const today = plan.week[0];

  return (
    <MpPage>
      <Rise as="header" className="mb-10 md:mb-14">
        <p className="mp-eyebrow mb-3" style={{ color: HUES.purple.c }}>
          Study plan
        </p>
        <h1 className="mp-display">
          {plan.daysLeft === null
            ? phase.title
            : plan.daysLeft === 0
              ? "Test day. You've got this."
              : `${plan.daysLeft} day${plan.daysLeft === 1 ? "" : "s"} to your SAT.`}
        </h1>
        <p className="mp-lede mt-4 max-w-[36rem]">
          {plan.daysLeft === null ? phase.body : `${phase.title} ${phase.body}`}
        </p>
        <div className="mt-7 flex flex-wrap gap-2">
          {today && today.kind === "practice" && today.focus[0] && (
            <Link href={skillPracticeHref(today.focus[0])} className="mp-btn mp-btn--ink mp-press">
              Start today&apos;s practice
            </Link>
          )}
          {today?.kind === "test" && (
            <Link href="/practice-test" className="mp-btn mp-btn--ink mp-press">
              Take today&apos;s practice test
            </Link>
          )}
          {!examDate && (
            <Link href="/overview" className="mp-btn mp-btn--soft mp-press">
              Set your exam date
            </Link>
          )}
        </div>
      </Rise>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {/* Score estimate */}
        <Rise className="mp-card flex flex-col md:col-span-7">
          <div className="flex items-center gap-2.5">
            <MpIcon icon={Gauge} hue="purple" size={28} />
            <p className="text-[14px] font-semibold" style={{ color: HUES.purple.c }}>
              Estimated score
            </p>
          </div>
          {estimate.total ? (
            <>
              <p className="mp-num mt-6 text-[56px] md:text-[64px]">{estimate.total.score}</p>
              <p className="mt-1 text-[14px] text-[var(--mp-muted)] tabular-nums">
                Likely {estimate.total.low}–{estimate.total.high}
                {goal && (
                  <>
                    {" · "}
                    {estimate.total.score >= goal
                      ? `at or above your ${goal} goal`
                      : `${goal - estimate.total.score} points to your ${goal} goal`}
                  </>
                )}
              </p>
            </>
          ) : (
            <p className="mt-6 text-[22px] font-semibold leading-tight tracking-[-0.03em]">
              Practice both sections to see a total.
            </p>
          )}
          <div className="mp-inset mt-6 grid grid-cols-2 divide-x divide-[var(--mp-line)] !p-0">
            <SectionScore label="Reading & Writing" hue={SECTION_HUE.rw} value={estimate.rw} />
            <SectionScore label="Math" hue={SECTION_HUE.math} value={estimate.math} />
          </div>
          <Trend history={history} />
          <p className="mt-5 text-[12px] leading-5 text-[var(--mp-faint)]">
            A rough estimate from the first try on each question you&apos;ve answered, weighted by
            difficulty. It isn&apos;t an official College Board score.
          </p>
        </Rise>

        {/* Today */}
        <Rise className="mp-card flex flex-col md:col-span-5">
          <div className="flex items-center gap-2.5">
            <MpIcon icon={Target} hue="orange" size={28} />
            <p className="text-[14px] font-semibold" style={{ color: HUES.orange.c }}>
              Today
            </p>
          </div>
          {today?.kind === "rest" ? (
            <p className="mt-6 text-[22px] font-semibold leading-tight tracking-[-0.03em]">
              Exam day. No practice. Eat breakfast and bring your device charged.
            </p>
          ) : today?.kind === "test" ? (
            <>
              <p className="mp-num mt-6 text-[52px]">1</p>
              <p className="text-[14px] text-[var(--mp-muted)]">full practice test, timed</p>
            </>
          ) : (
            <>
              <p className="mp-num mt-6 text-[52px]">{today?.questions ?? plan.dailyQuestions}</p>
              <p className="text-[14px] text-[var(--mp-muted)]">questions, focused on</p>
              <ul className="mt-4 space-y-2">
                {today?.focus.map((s) => (
                  <li key={`${s.section}:${s.skill}`}>
                    <Link
                      href={skillPracticeHref(s)}
                      className="mp-inset flex items-center justify-between gap-3 !px-4 !py-3 hover:opacity-80"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-semibold">{s.skill}</span>
                        <span className="block text-[12px] text-[var(--mp-muted)]">
                          {s.section === "math" ? "Math" : "Reading & Writing"} · {s.answered ? `${pct(s.accuracy)} so far` : "not tried yet"}
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-[var(--mp-faint)]">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <Link href="/review" className="mp-btn mp-btn--soft mp-btn--sm mp-press mt-auto self-start pt-0" style={{ marginTop: 24 }}>
            Review your mistakes too
          </Link>
        </Rise>
      </div>

      <MpSection
        title="This week."
        sub={
          examDate
            ? `Counting down to ${examDate.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}.`
            : "A rolling week. Set an exam date to count down to it."
        }
      >
        <ol className="mp-card overflow-hidden !p-0">
          {plan.week.map((day, i) => (
            <li
              key={day.date.toISOString()}
              className="grid grid-cols-[88px_1fr] items-center gap-4 border-t border-[var(--mp-line)] px-5 py-3.5 first:border-t-0 sm:grid-cols-[120px_1fr_auto]"
              aria-current={i === 0 ? "date" : undefined}
              style={i === 0 ? { background: HUES.purple.t } : undefined}
            >
              <span className="text-[13.5px] font-semibold">
                {i === 0 ? "Today" : day.date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
              </span>
              <span className="flex min-w-0 items-center gap-2 text-[14px]">
                {day.kind === "test" ? (
                  <>
                    <ClipboardCheck className="h-4 w-4 shrink-0" style={{ color: HUES.blue.c }} aria-hidden="true" />
                    Full practice test
                  </>
                ) : day.kind === "rest" ? (
                  <>
                    <CalendarDays className="h-4 w-4 shrink-0" style={{ color: HUES.green.c }} aria-hidden="true" />
                    SAT day
                  </>
                ) : (
                  <span className="truncate">
                    {day.focus.map((s) => s.skill).join(" + ") || "Mixed practice"}
                  </span>
                )}
              </span>
              <span className="col-span-2 text-[12.5px] text-[var(--mp-muted)] tabular-nums sm:col-span-1 sm:text-right">
                {day.kind === "practice" ? `${day.questions} questions` : day.kind === "test" ? "~2 h 14 min" : "Rest"}
              </span>
            </li>
          ))}
        </ol>
      </MpSection>

      <MpSection title="Where the points are." sub="Your weakest skills first. Untried skills count as gaps.">
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {plan.focus.map((s) => (
            <li key={`${s.section}:${s.skill}`} className="mp-card !p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold">{s.skill}</p>
                  <p className="text-[12.5px] text-[var(--mp-muted)]">
                    {s.domain} · {s.answered} answered
                  </p>
                </div>
                <span className="text-[15px] font-semibold tabular-nums" style={{ color: HUES[SECTION_HUE[s.section]].d }}>
                  {pct(s.accuracy)}
                </span>
              </div>
              <MpBar
                className="mt-4"
                value={s.accuracy ?? 0}
                hue={SECTION_HUE[s.section]}
                label={`${s.skill} accuracy`}
              />
              <Link href={skillPracticeHref(s)} className="mp-btn mp-btn--soft mp-btn--sm mp-press mt-4">
                Practice this skill
              </Link>
            </li>
          ))}
        </ul>
      </MpSection>
    </MpPage>
  );
}
