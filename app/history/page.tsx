"use client";

import { auth, db } from "@/lib/firebase";
import {
  CountUp,
  EASE,
  HUES,
  MpEmpty,
  MpIcon,
  MpPage,
  MpRing,
  MpSection,
  MpSegmented,
  Rise,
  isMathDomain,
} from "components/mp/kit";
import type { Auth } from "firebase/auth";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarDays, Check, ChevronRight, Target, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

interface HistoryQuestion {
  id: string;
  questionId?: string | number;
  category?: string;
  domain?: string;
  skill?: string;
  difficulty?: string;
  lastAttemptedAt?: string | number | Date | { toDate: () => Date };
  attempts?: { isCorrect?: boolean }[];
}

type ResultFilter = "all" | "missed" | "correct";
type SectionFilter = "all" | "rw" | "math";
const PAGE = 30;

const isMath = (q: HistoryQuestion) =>
  isMathDomain(q.domain) || isMathDomain(q.category);

/** Math questions open in the math player; everything else in Reading & Writing. */
function questionHref(q: HistoryQuestion) {
  const id = String(q.questionId ?? q.id);
  if (isMath(q)) {
    const params = new URLSearchParams({ question_id: id });
    if (q.domain) params.set("domain", q.domain);
    if (q.skill) params.set("skill", q.skill);
    return `/question-rush/math?${params.toString()}`;
  }
  return `/question-rush/rw?question_id=${encodeURIComponent(id)}`;
}

function getAttempt(question: HistoryQuestion) {
  return question.attempts?.at(-1) ?? null;
}

function toDate(value: HistoryQuestion["lastAttemptedAt"]): Date | null {
  if (!value) return null;
  const date =
    value instanceof Date
      ? value
      : typeof value === "object" && "toDate" in value
        ? value.toDate()
        : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatRelativeDate(date: Date | null) {
  if (!date) return "Recently";
  const days = Math.floor(
    (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24),
  );
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function HistoryPage() {
  const [questions, setQuestions] = useState<HistoryQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    let unsubscribeQuestions: (() => void) | undefined;

    const unsubscribeAuth = auth
      ? (auth as Auth).onAuthStateChanged((user) => {
          unsubscribeQuestions?.();
          unsubscribeQuestions = undefined;

          if (!user || !db) {
            setIsAuthenticated(false);
            setQuestions([]);
            setIsLoading(false);
            return;
          }

          setIsAuthenticated(true);
          setIsLoading(true);
          const historyQuery = query(
            collection(db, "userProgress"),
            where("userId", "==", user.uid),
          );
          unsubscribeQuestions = onSnapshot(
            historyQuery,
            (snapshot) => {
              const rows = snapshot.docs
                .map(
                  (document) =>
                    ({
                      ...document.data(),
                      id: document.id,
                    }) as HistoryQuestion,
                )
                .sort((a, b) => {
                  return (
                    (toDate(b.lastAttemptedAt)?.getTime() ?? 0) -
                    (toDate(a.lastAttemptedAt)?.getTime() ?? 0)
                  );
                });
              setQuestions(rows);
              setIsLoading(false);
            },
            (error) => {
              console.error("Error fetching question history:", error);
              setIsLoading(false);
            },
          );
        })
      : undefined;

    if (!auth) setIsLoading(false);

    return () => {
      unsubscribeAuth?.();
      unsubscribeQuestions?.();
    };
  }, []);

  const correctCount = questions.filter(
    (question) => getAttempt(question)?.isCorrect,
  ).length;
  const accuracyRate =
    questions.length > 0
      ? Math.round((correctCount / questions.length) * 100)
      : 0;

  const activity = useMemo(() => {
    const counts = new Map<string, number>();
    for (const question of questions) {
      const date = toDate(question.lastAttemptedAt);
      if (!date) continue;
      const key = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
      ).toDateString();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    return Array.from({ length: 30 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (29 - index));
      return { date, count: counts.get(date.toDateString()) ?? 0 };
    });
  }, [questions]);
  const activityMax = Math.max(...activity.map((day) => day.count), 1);
  const activeDays = new Set(
    activity
      .filter((day) => day.count > 0)
      .map((day) => day.date.toDateString()),
  ).size;

  const [result, setResult] = useState<ResultFilter>("all");
  const [section, setSection] = useState<SectionFilter>("all");
  const [shown, setShown] = useState(PAGE);

  const filtered = useMemo(
    () =>
      questions.filter((q) => {
        const ok = Boolean(getAttempt(q)?.isCorrect);
        if (result === "missed" && ok) return false;
        if (result === "correct" && !ok) return false;
        if (section === "math" && !isMath(q)) return false;
        if (section === "rw" && isMath(q)) return false;
        return true;
      }),
    [questions, result, section],
  );
  const missedCount = questions.length - correctCount;
  const last30 = activity.reduce((sum, day) => sum + day.count, 0);

  useEffect(() => setShown(PAGE), [result, section]);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-[1120px] pt-6" aria-busy="true">
        <div className="h-14 w-full max-w-md animate-pulse rounded-2xl bg-[#f5f5f7]" />
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-[28px] bg-[#f5f5f7]" />
          ))}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <MpPage>
        <Rise className="mp-card mx-auto mt-10 max-w-lg text-center !p-10">
          <Image src="/character/student.png" alt="" width={120} height={120} className="mx-auto h-24 w-auto" />
          <h1 className="mp-h2 mt-5">Sign in to see your history.</h1>
          <p className="mp-lede mx-auto mt-2 max-w-sm !text-[15px]">
            Every question you answer is saved here, so you can come back to the ones you missed.
          </p>
          <Link href="/sign-in?next=/history" className="mp-btn mp-btn--ink mp-press mt-7">
            Sign in
          </Link>
        </Rise>
      </MpPage>
    );
  }

  return (
    <MpPage>
      <Rise as="header" className="mb-10 md:mb-14">
        <p className="mp-eyebrow mb-3" style={{ color: HUES.purple.c }}>
          History
        </p>
        <h1 className="mp-display">Every answer, in one place.</h1>
        <p className="mp-lede mt-4 max-w-[34rem]">
          Revisit what you missed, see what stuck, and pick up where you left off.
        </p>
        <div className="mt-7 flex flex-wrap gap-2">
          <Link href="/question-rush" className="mp-btn mp-btn--ink mp-press">
            Practice now
          </Link>
          {missedCount > 0 && (
            <button type="button" onClick={() => setResult("missed")} className="mp-btn mp-btn--soft mp-press">
              Review {missedCount} missed
            </button>
          )}
        </div>
      </Rise>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <Rise className="mp-card flex items-center gap-6 md:col-span-5">
          <MpRing value={questions.length ? correctCount / questions.length : 0} hue="green" size={132} stroke={14}>
            <div>
              <span className="mp-num block text-[32px]">{accuracyRate}%</span>
              <span className="mt-1 block text-[12px] text-[var(--mp-muted)]">accuracy</span>
            </div>
          </MpRing>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <MpIcon icon={Target} hue="green" size={28} />
              <p className="text-[14px] font-semibold" style={{ color: HUES.green.c }}>Latest attempts</p>
            </div>
            <p className="mt-4 text-[15px] leading-snug text-[var(--mp-muted)]">
              <span className="font-semibold text-[var(--mp-ink)]">{correctCount.toLocaleString()}</span> right,{" "}
              <span className="font-semibold text-[var(--mp-ink)]">{missedCount.toLocaleString()}</span> to revisit, across{" "}
              <span className="font-semibold text-[var(--mp-ink)]">{questions.length.toLocaleString()}</span> questions.
            </p>
          </div>
        </Rise>

        <Rise className="mp-card md:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <MpIcon icon={CalendarDays} hue="blue" size={28} />
              <p className="text-[14px] font-semibold" style={{ color: HUES.blue.c }}>Last 30 days</p>
            </div>
            <p className="text-[13px] text-[var(--mp-muted)]">
              <CountUp value={last30} /> questions · {activeDays} active {activeDays === 1 ? "day" : "days"}
            </p>
          </div>
          <div
            className="mt-6 flex h-32 items-end gap-[3px] sm:gap-1"
            role="img"
            aria-label={`Practice activity for the last 30 days, ${last30} questions answered`}
          >
            {activity.map((day, i) => (
              <div
                key={day.date.toISOString()}
                title={`${day.date.toLocaleDateString()}: ${day.count} questions`}
                className="flex h-full flex-1 items-end"
              >
                <motion.span
                  className="block w-full rounded-[4px]"
                  style={{
                    background: day.count > 0 ? HUES.blue.c : "rgba(18,18,18,0.08)",
                    height: `${Math.max((day.count / activityMax) * 100, 4)}%`,
                    transformOrigin: "bottom",
                  }}
                  initial={reduce ? false : { scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.6, ease: EASE, delay: i * 0.012 }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex justify-between text-[12px] text-[var(--mp-muted)]">
            <span>
              {activity[0]?.date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            </span>
            <span>Today</span>
          </div>
        </Rise>
      </div>

      <MpSection
        title="Answered questions."
        sub={`${filtered.length.toLocaleString()} ${filtered.length === 1 ? "question" : "questions"}, newest first.`}
        action={
          <div className="flex flex-wrap gap-2">
            <MpSegmented<SectionFilter>
              label="Section"
              value={section}
              onChange={setSection}
              options={[
                { value: "all", label: "All" },
                { value: "rw", label: "R&W" },
                { value: "math", label: "Math" },
              ]}
            />
            <MpSegmented<ResultFilter>
              label="Result"
              value={result}
              onChange={setResult}
              options={[
                { value: "all", label: "All" },
                { value: "missed", label: "Missed" },
                { value: "correct", label: "Correct" },
              ]}
            />
          </div>
        }
      >
        {filtered.length > 0 ? (
          <div className="mp-card !p-2.5">
            <ul className="overflow-hidden rounded-[20px] bg-white shadow-[0_0_0_1px_var(--mp-line)]">
              {filtered.slice(0, shown).map((question) => {
                const isCorrect = Boolean(getAttempt(question)?.isCorrect);
                const math = isMath(question);
                const date = toDate(question.lastAttemptedAt);
                const tries = question.attempts?.length ?? 0;
                return (
                  <li key={question.id} className="border-t border-[var(--mp-line)] first:border-t-0">
                    <Link
                      href={questionHref(question)}
                      className="group flex items-center justify-between gap-3 px-4 py-3.5 outline-none transition-colors hover:bg-[var(--mp-panel)] focus-visible:bg-[var(--mp-panel)] active:bg-[#ececef] sm:px-5"
                    >
                      <span className="flex min-w-0 items-center gap-3.5">
                        <span
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
                          style={{
                            background: isCorrect ? HUES.green.t : HUES.orange.t,
                            color: isCorrect ? HUES.green.d : HUES.orange.d,
                          }}
                          aria-label={isCorrect ? "Correct" : "Missed"}
                        >
                          {isCorrect ? <Check className="h-4 w-4" strokeWidth={2.6} /> : <X className="h-4 w-4" strokeWidth={2.6} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[15px] font-semibold tracking-[-0.01em]">
                            {question.skill || question.category || `Question ${question.questionId ?? question.id}`}
                          </span>
                          <span className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] text-[var(--mp-muted)]">
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ background: math ? HUES.blue.c : HUES.green.c }}
                            />
                            {[math ? "Math" : "Reading & Writing", question.difficulty, tries > 1 ? `${tries} tries` : null]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="hidden text-[13px] text-[var(--mp-muted)] sm:inline">{formatRelativeDate(date)}</span>
                        <ChevronRight className="h-4 w-4 text-[var(--mp-faint)] transition-transform duration-200 group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {shown < filtered.length && (
              <div className="flex justify-center pt-2.5">
                <button
                  type="button"
                  onClick={() => setShown((n) => n + PAGE)}
                  className="mp-btn mp-btn--white mp-btn--sm mp-press"
                >
                  Show {Math.min(PAGE, filtered.length - shown)} more
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="mp-card">
            <MpEmpty
              art={questions.length ? "/character/tutor.png" : "/character/student.png"}
              title={questions.length ? "Nothing matches these filters." : "No answers yet."}
              body={
                questions.length
                  ? "Try another section or result."
                  : "Answer a few questions and they'll show up here."
              }
              action={
                questions.length ? (
                  <button
                    type="button"
                    onClick={() => {
                      setResult("all");
                      setSection("all");
                    }}
                    className="mp-btn mp-btn--white mp-btn--sm mp-press"
                  >
                    Clear filters
                  </button>
                ) : (
                  <Link href="/question-rush" className="mp-btn mp-btn--ink mp-btn--sm mp-press">
                    Start practicing
                  </Link>
                )
              }
            />
          </div>
        )}
      </MpSection>
    </MpPage>
  );
}
