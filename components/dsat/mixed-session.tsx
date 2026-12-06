"use client";

import PassageContent from "@/components/dsat/question-rush/PassageContent";
import { MathText } from "@/components/MathText";
import { SanitizedQuestionHtml } from "@/components/SanitizedQuestionHtml";
import {
  dayKey,
  firstUnanswered,
  itemKey,
  readDailySession,
  writeDailySession,
  type DailyResult,
  type DailySection,
} from "@/lib/dsat/daily-session";
import { isMathAnswerCorrect } from "@/lib/dsat/math-answer";
import {
  selectMixedPracticeQuestions,
  type MixedPracticeQuestion,
} from "@/lib/dsat/mixed-practice";
import { saveUserProgress } from "@/lib/dsat/questions-api";
import { auth } from "@/lib/firebase";
import { saveUserAnswer } from "@/lib/user-api";
import type { DSATQuestion, SATMathQuestion } from "@/types/dsat";
import { EASE, HUES, MpBar, MpRing } from "components/mp/kit";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  RotateCcw,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Item = MixedPracticeQuestion;

/** What makes one mixed session different from another. */
export interface MixedSessionConfig {
  /** Shown in the top bar and summary ("Daily Mix", "Mixed practice"). */
  title: string;
  perSection: number;
  storageKey: string;
  /** Distinguishes custom mixes saved under the same key. */
  tag?: string;
  filters?: {
    difficulties?: string[];
    rwDomains?: string[];
    mathDomains?: string[];
  };
  loadingTitle: string;
  /** Where "Change setup" goes on the summary (custom mixes only). */
  setupHref?: string;
}
const MAX_QUESTION_MS = 15 * 60 * 1000; // idle tabs shouldn't wreck the pace stats
const SECTION_HUE = {
  "Reading & Writing": HUES.green,
  Math: HUES.blue,
} as const;

const keyOf = (item: Item) => itemKey(item.section, item.question.question_id);
const isMath = (item: Item): item is Extract<Item, { section: "Math" }> =>
  item.section === "Math";

function isCorrectAnswer(item: Item, answer: string): boolean {
  const q = item.question;
  if (isMath(item) && item.question.question_type === "spr") {
    return isMathAnswerCorrect(
      answer,
      item.question.correct_answer,
      item.question.accepted_answers,
    );
  }
  return answer === q.correct_answer;
}

const formatTime = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
};

const testParam = (section: DailySection) =>
  section === "Math" ? "Math" : "Reading and Writing";

async function fetchQuestions<T>(url: string): Promise<T[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not load the practice questions.");
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error("Unexpected question data.");
  return data as T[];
}

/* -------------------------------------------------------------------------- */

export function MixedSession({ config }: { config: MixedSessionConfig }) {
  const { title, perSection, storageKey, tag, filters } = config;
  // Stable dependency for the filter object.
  const filterKey = JSON.stringify(filters ?? {});
  const reduce = useReducedMotion();
  const [items, setItems] = useState<Item[]>([]);
  const [results, setResults] = useState<Record<string, DailyResult>>({});
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState("");
  const [startedAt, setStartedAt] = useState(0);
  const [finishedAt, setFinishedAt] = useState<number | undefined>();
  const [reviewing, setReviewing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const questionStart = useRef(Date.now());
  const sprInput = useRef<HTMLInputElement>(null);
  const day = useMemo(() => dayKey(), []);

  /* ---- Session loading -------------------------------------------------- */

  const startNew = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      // Ask the server for a small random sample instead of the whole bank.
      const f = JSON.parse(filterKey) as NonNullable<
        MixedSessionConfig["filters"]
      >;
      const sampleUrl = (section: DailySection, domains?: string[]) => {
        const params = new URLSearchParams({
          test: testParam(section),
          sample: String(perSection),
        });
        if (f.difficulties?.length)
          params.set("difficulty", f.difficulties.join(","));
        if (domains?.length) params.set("domain", domains.join(","));
        return `/api/questions?${params.toString()}`;
      };
      const [rw, math] = await Promise.all([
        fetchQuestions<DSATQuestion>(
          sampleUrl("Reading & Writing", f.rwDomains),
        ),
        fetchQuestions<SATMathQuestion>(sampleUrl("Math", f.mathDomains)),
      ]);
      // Narrow filters can leave fewer questions than asked for: keep the
      // sections even and use what there is.
      const n = Math.min(perSection, rw.length, math.length);
      if (n < 1) {
        throw new Error(
          rw.length === 0
            ? "No Reading & Writing questions match this setup."
            : "No Math questions match this setup.",
        );
      }
      const session = selectMixedPracticeQuestions(rw, math, Math.random, n);
      setItems(session);
      setResults({});
      setIndex(0);
      setSelected("");
      setStartedAt(Date.now());
      setFinishedAt(undefined);
      setReviewing(false);
      setSaveError("");
      questionStart.current = Date.now();
    } catch (e) {
      console.error(`Could not start ${title}:`, e);
      setLoadError(
        e instanceof Error
          ? e.message
          : "Could not load the practice questions.",
      );
    } finally {
      setLoading(false);
    }
  }, [filterKey, perSection, title]);

  /** Bring back today's saved mix, in the same order with the same answers. */
  const restore = useCallback(async (): Promise<boolean> => {
    const saved = readDailySession(
      typeof window === "undefined" ? undefined : window.localStorage,
      day,
      storageKey,
      tag,
    );
    if (!saved || saved.items.length === 0) return false;
    try {
      const ids = (section: DailySection) =>
        saved.items.filter((i) => i.section === section).map((i) => i.id);
      const [rw, math] = await Promise.all([
        fetchQuestions<DSATQuestion>(
          `/api/questions?test=${encodeURIComponent(testParam("Reading & Writing"))}&question_ids=${encodeURIComponent(ids("Reading & Writing").join(","))}`,
        ),
        fetchQuestions<SATMathQuestion>(
          `/api/questions?test=Math&question_ids=${encodeURIComponent(ids("Math").join(","))}`,
        ),
      ]);
      const byKey = new Map<string, Item>();
      rw.forEach((q) =>
        byKey.set(itemKey("Reading & Writing", q.question_id), {
          section: "Reading & Writing",
          question: q,
        }),
      );
      math.forEach((q) =>
        byKey.set(itemKey("Math", q.question_id), {
          section: "Math",
          question: q,
        }),
      );
      const restored = saved.items.map((i) =>
        byKey.get(itemKey(i.section, i.id)),
      );
      if (restored.some((r) => !r)) return false; // a question was removed from the bank

      setItems(restored as Item[]);
      setResults(saved.results);
      const frontier = firstUnanswered(saved.items, saved.results);
      setIndex(Math.min(saved.index, frontier, saved.items.length - 1));
      setStartedAt(saved.startedAt);
      setFinishedAt(saved.finishedAt);
      setReviewing(false);
      questionStart.current = Date.now();
      return true;
    } catch (e) {
      console.error(`Could not restore ${title}:`, e);
      return false;
    }
  }, [day, storageKey, tag, title]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ok = await restore();
      if (cancelled) return;
      if (ok) setLoading(false);
      else await startNew();
    })();
    return () => {
      cancelled = true;
    };
  }, [restore, startNew]);

  // Save after every change so a reload picks up exactly here.
  useEffect(() => {
    if (!items.length || !startedAt) return;
    writeDailySession(
      window.localStorage,
      {
        version: 1,
        day,
        items: items.map((i) => ({
          section: i.section,
          id: i.question.question_id,
        })),
        results,
        index,
        startedAt,
        finishedAt,
        tag,
      },
      storageKey,
    );
  }, [items, results, index, startedAt, finishedAt, day, storageKey, tag]);

  /* ---- Derived ---------------------------------------------------------- */

  const current = items[index];
  const currentResult = current ? results[keyOf(current)] : undefined;
  const frontier = useMemo(
    () =>
      firstUnanswered(
        items.map((i) => ({ section: i.section, id: i.question.question_id })),
        results,
      ),
    [items, results],
  );
  const answered = Object.keys(results).length;
  const correct = Object.values(results).filter((r) => r.isCorrect).length;
  const finished = finishedAt !== undefined;
  const timeOnQuestions =
    Object.values(results).reduce((n, r) => n + r.timeMs, 0) +
    (!finished && current && !currentResult
      ? Math.min(now - questionStart.current, MAX_QUESTION_MS)
      : 0);

  // One clock tick a second while a question is open.
  useEffect(() => {
    if (finished || !current || currentResult) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [finished, current, currentResult]);

  /* ---- Actions ---------------------------------------------------------- */

  const goTo = useCallback(
    (i: number) => {
      if (i < 0 || i >= items.length || i > frontier) return;
      setIndex(i);
      setSelected("");
      setSaveError("");
      if (!results[keyOf(items[i])]) questionStart.current = Date.now();
    },
    [items, frontier, results],
  );

  const submit = useCallback(async () => {
    if (!current || currentResult) return;
    const answer = selected.trim();
    if (!answer) return;
    const q = current.question;
    const isCorrect = isCorrectAnswer(current, answer);
    const timeMs = Math.min(
      Date.now() - questionStart.current,
      MAX_QUESTION_MS,
    );
    setResults((prev) => ({
      ...prev,
      [keyOf(current)]: { answer, isCorrect, timeMs },
    }));

    if (!auth?.currentUser) return;
    const saves = await Promise.allSettled([
      saveUserProgress(q.question_id, answer, isCorrect, timeMs, q),
      saveUserAnswer(q.question_id, q.domain, current.section, isCorrect),
    ]);
    const failed = saves.find(
      (s): s is PromiseRejectedResult => s.status === "rejected",
    );
    if (failed) {
      console.error(`Could not save ${title} answer:`, failed.reason);
      setSaveError(
        "Saved on this device, but we couldn't sync it to your account. Check your connection.",
      );
    }
  }, [current, currentResult, selected]);

  const next = useCallback(() => {
    if (index < items.length - 1) {
      goTo(index + 1);
    } else if (frontier >= items.length) {
      setFinishedAt((f) => f ?? Date.now());
      setReviewing(false);
    }
  }, [index, items.length, frontier, goTo]);

  // Keyboard: A–D or 1–4 pick, Enter checks / continues, ← → move between answered questions.
  useEffect(() => {
    if (!current || (finished && !reviewing)) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      if (typing) return; // the grid-in form handles its own Enter
      const choices = Object.keys(current.question.choices ?? {});
      const k = e.key.toUpperCase();
      if (!currentResult && choices.length) {
        const pick = /^[1-9]$/.test(k)
          ? choices[Number(k) - 1]
          : choices.find((c) => c === k);
        if (pick) {
          e.preventDefault();
          setSelected(pick);
          return;
        }
      }
      if (e.key === "Enter" && target?.tagName !== "BUTTON") {
        e.preventDefault();
        if (!currentResult) void submit();
        else if (!finished) next();
      } else if (e.key === "ArrowRight" && currentResult) {
        e.preventDefault();
        if (finished) goTo(index + 1);
        else next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(index - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, currentResult, finished, reviewing, submit, next, goTo, index]);

  // A small celebration when a strong mix is finished (once, never with reduced motion).
  const celebrated = useRef(false);
  useEffect(() => {
    if (!finished || reviewing || reduce || celebrated.current || !items.length)
      return;
    celebrated.current = true;
    if (correct / items.length < 0.7) return;
    void import("canvas-confetti").then(({ default: confetti }) =>
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.35 },
        colors: [
          HUES.green.c,
          HUES.blue.c,
          HUES.yellow.c,
          HUES.orange.c,
          HUES.pink.c,
        ],
        disableForReducedMotion: true,
      }),
    );
  }, [finished, reviewing, reduce, correct, items.length]);

  /* ---- States ----------------------------------------------------------- */

  if (loading) {
    return (
      <Shell>
        <div
          className="flex min-h-[70vh] flex-col items-center justify-center text-center"
          aria-busy="true"
        >
          <Image
            src="/character/moriprep.png"
            alt=""
            width={220}
            height={146}
            className="h-auto w-[180px]"
            priority
          />
          <p className="mp-h3 mt-6">{config.loadingTitle}</p>
          <p className="mt-1 text-[14px] text-[var(--mp-muted)]">
            {perSection} Reading &amp; Writing, {perSection} Math.
          </p>
        </div>
      </Shell>
    );
  }

  if (loadError && !items.length) {
    return (
      <Shell>
        <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
          <Image
            src="/character/tutor.png"
            alt=""
            width={140}
            height={140}
            className="h-24 w-auto"
          />
          <p className="mp-h3 mt-5">We couldn&apos;t load your questions.</p>
          <p className="mt-1 max-w-sm text-[14px] text-[var(--mp-muted)]">
            {loadError}{" "}
            {config.setupHref
              ? "Try a wider setup, or try again."
              : "Check your connection and try again."}
          </p>
          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={() => void startNew()}
              className="mp-btn mp-btn--ink mp-press"
            >
              Try again
            </button>
            {config.setupHref && (
              <Link
                href={config.setupHref}
                className="mp-btn mp-btn--soft mp-press"
              >
                Change setup
              </Link>
            )}
            <Link href="/overview" className="mp-btn mp-btn--soft mp-press">
              Back to Overview
            </Link>
          </div>
        </div>
      </Shell>
    );
  }

  if (finished && !reviewing) {
    return (
      <Summary
        items={items}
        results={results}
        totalMs={timeOnQuestions}
        onReview={(i) => {
          setReviewing(true);
          setIndex(i);
          setSelected("");
        }}
        onAgain={() => {
          celebrated.current = false;
          void startNew();
        }}
        title={title}
        setupHref={config.setupHref}
      />
    );
  }

  if (!current) return null;

  /* ---- Question view ---------------------------------------------------- */

  const q = current.question;
  const hue = SECTION_HUE[current.section];
  const math = isMath(current) ? current.question : null;
  const rw =
    current.section === "Reading & Writing"
      ? (current.question as DSATQuestion)
      : null;
  const rawHtml = math?.source_file.startsWith("raw-math/") ?? false;
  const isSpr = math?.question_type === "spr";
  const choices = q.choices ?? {};
  const shown = currentResult?.answer ?? selected;
  const isLast = index === items.length - 1;

  const renderMath = (text: string) =>
    math ? (
      rawHtml ? (
        <SanitizedQuestionHtml html={text} />
      ) : (
        <MathText
          text={text}
          mathExpressions={math.math_expressions}
          figures={math.figures}
        />
      )
    ) : (
      text
    );

  return (
    <Shell>
      {/* Top bar */}
      <header className="sticky top-0 z-30 -mx-4 border-b border-[var(--mp-line)] bg-white/85 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3">
          {reviewing ? (
            <button
              type="button"
              onClick={() => setReviewing(false)}
              className="mp-btn mp-btn--soft mp-btn--sm mp-press"
            >
              <ArrowLeft className="h-4 w-4" /> Summary
            </button>
          ) : (
            <Link
              href="/overview"
              aria-label={`Exit ${title}. Your progress is saved.`}
              title="Your progress is saved"
              className="mp-press grid h-9 w-9 place-items-center rounded-full bg-[var(--mp-panel)] text-[var(--mp-muted)] outline-none hover:text-[var(--mp-ink)] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
            >
              <X className="h-4 w-4" />
            </Link>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold tracking-[-0.015em]">
              {title}
              <span className="ml-2 font-medium text-[var(--mp-muted)]">
                {index + 1} of {items.length}
              </span>
            </p>
          </div>
          <span
            className="mp-chip bg-[var(--mp-panel)] tabular-nums text-[var(--mp-muted)]"
            aria-label="Time on questions"
          >
            <Clock3 className="h-3.5 w-3.5" />
            {formatTime(timeOnQuestions)}
          </span>
          <span
            className="mp-chip tabular-nums"
            style={{ background: HUES.green.t, color: HUES.green.d }}
            aria-label={`${correct} correct of ${answered} answered`}
          >
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
            {correct}/{answered}
          </span>
        </div>

        {/* Progress dots */}
        <ol
          className="mx-auto flex max-w-[1200px] gap-1 pb-3"
          aria-label="Questions"
        >
          {items.map((it, i) => {
            const r = results[keyOf(it)];
            const reachable = i <= frontier;
            const isCurrent = i === index;
            return (
              <li key={keyOf(it)} className="flex-1">
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => goTo(i)}
                  aria-label={`Question ${i + 1}, ${it.section}${r ? (r.isCorrect ? ", correct" : ", missed") : ""}`}
                  aria-current={isCurrent ? "step" : undefined}
                  className="group block w-full py-1.5 outline-none disabled:cursor-default"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-[background-color,transform] duration-200 group-focus-visible:ring-2 group-focus-visible:ring-[var(--mp-blue)] ${isCurrent ? "scale-y-[1.6]" : ""}`}
                    style={{
                      background: r
                        ? r.isCorrect
                          ? HUES.green.c
                          : HUES.orange.c
                        : isCurrent
                          ? "var(--mp-ink)"
                          : "rgba(18,18,18,0.1)",
                    }}
                  />
                </button>
              </li>
            );
          })}
        </ol>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={keyOf(current)}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="mx-auto max-w-[1200px] pb-28 pt-6 md:pt-8"
        >
          {/* Meta */}
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span
              className="mp-chip"
              style={{ background: hue.t, color: hue.d }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: hue.c }}
              />
              {current.section}
            </span>
            <span className="text-[13px] text-[var(--mp-muted)]">
              {[q.domain, q.skill].filter(Boolean).join(" · ")}
            </span>
            {q.difficulty && (
              <span
                className="ml-auto text-[12.5px] font-semibold"
                style={{
                  color:
                    q.difficulty === "Hard"
                      ? HUES.orange.d
                      : q.difficulty === "Medium"
                        ? HUES.yellow.d
                        : HUES.green.d,
                }}
              >
                {q.difficulty}
              </span>
            )}
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${rw ? "lg:grid-cols-2" : "mx-auto max-w-[760px]"}`}
          >
            {/* Stimulus */}
            <section
              aria-label={rw ? "Passage" : "Question"}
              className={`mp-card passage-content !bg-white !p-6 shadow-[0_0_0_1px_var(--mp-line)] md:!p-8 ${rw ? "lg:sticky lg:top-[120px] lg:self-start" : ""}`}
            >
              <div className="font-serif text-[17px] leading-[1.7] text-[#1c1c1e] sm:text-[18.5px]">
                {rw ? (
                  <PassageContent question={rw} />
                ) : math ? (
                  renderMath(math.question)
                ) : null}
              </div>
            </section>

            {/* Answer */}
            <section aria-label="Answer" className="flex flex-col">
              {rw?.prompt && (
                <p className="mb-5 font-serif text-[17px] leading-relaxed text-[#1c1c1e] sm:text-[18.5px]">
                  {rw.prompt}
                </p>
              )}

              {isSpr ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (currentResult) next();
                    else void submit();
                  }}
                  className="mp-card !p-5"
                >
                  <label
                    htmlFor="spr-answer"
                    className="text-[14px] font-semibold"
                  >
                    Your answer
                  </label>
                  <p className="mt-0.5 text-[12.5px] text-[var(--mp-muted)]">
                    Type a number, fraction (3/4) or decimal.
                    <span className="hidden md:inline">
                      {" "}
                      Press Enter to check.
                    </span>
                  </p>
                  <input
                    id="spr-answer"
                    ref={sprInput}
                    value={currentResult?.answer ?? selected}
                    onChange={(e) => setSelected(e.target.value)}
                    readOnly={!!currentResult}
                    inputMode="decimal"
                    autoComplete="off"
                    autoFocus
                    className="mp-input mt-3 w-full font-mono !text-[17px]"
                    style={
                      currentResult
                        ? {
                            boxShadow: `0 0 0 2px ${currentResult.isCorrect ? HUES.green.c : HUES.orange.c}`,
                          }
                        : undefined
                    }
                    placeholder="e.g. 12 or 3/4"
                  />
                </form>
              ) : (
                <div
                  role="radiogroup"
                  aria-label="Answer choices"
                  className="space-y-2.5"
                >
                  {Object.entries(choices).map(([letter, text], i) => {
                    const isPicked = shown === letter;
                    const isRight = letter === q.correct_answer;
                    const state = currentResult
                      ? isRight
                        ? "right"
                        : isPicked
                          ? "wrong"
                          : "idle"
                      : isPicked
                        ? "picked"
                        : "idle";
                    const tone =
                      state === "right"
                        ? {
                            ring: HUES.green.c,
                            bg: HUES.green.t,
                            badge: HUES.green.c,
                          }
                        : state === "wrong"
                          ? {
                              ring: HUES.orange.c,
                              bg: HUES.orange.t,
                              badge: HUES.orange.c,
                            }
                          : state === "picked"
                            ? {
                                ring: HUES.blue.c,
                                bg: "#fff",
                                badge: HUES.blue.c,
                              }
                            : null;
                    return (
                      <button
                        key={letter}
                        type="button"
                        role="radio"
                        aria-checked={isPicked}
                        aria-keyshortcuts={`${letter} ${i + 1}`}
                        disabled={!!currentResult}
                        onClick={() => setSelected(letter)}
                        className="mp-press flex w-full items-center gap-3.5 rounded-[18px] px-4 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] disabled:cursor-default"
                        style={{
                          background: tone?.bg ?? "#fff",
                          boxShadow: `0 0 0 ${tone ? 2 : 1}px ${tone?.ring ?? "rgba(18,18,18,0.14)"}`,
                          opacity: currentResult && state === "idle" ? 0.6 : 1,
                        }}
                      >
                        <span
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[13px] font-bold"
                          style={
                            tone
                              ? { background: tone.badge, color: "#fff" }
                              : {
                                  boxShadow:
                                    "inset 0 0 0 1.5px rgba(18,18,18,0.35)",
                                  color: "var(--mp-ink)",
                                }
                          }
                          aria-hidden="true"
                        >
                          {state === "right" ? (
                            <Check className="h-4 w-4" strokeWidth={3} />
                          ) : state === "wrong" ? (
                            <X className="h-4 w-4" strokeWidth={3} />
                          ) : (
                            letter
                          )}
                        </span>
                        <span className="min-w-0 flex-1 font-serif text-[16.5px] leading-snug text-[#1c1c1e] sm:text-[18px]">
                          {renderMath(text)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Feedback */}
              <AnimatePresence initial={false}>
                {currentResult && (
                  <motion.div
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    role="status"
                    className="mt-5 rounded-[22px] p-5"
                    style={{
                      background: currentResult.isCorrect
                        ? HUES.green.t
                        : HUES.orange.t,
                    }}
                  >
                    <p
                      className="text-[17px] font-semibold tracking-[-0.02em]"
                      style={{
                        color: currentResult.isCorrect
                          ? HUES.green.d
                          : HUES.orange.d,
                      }}
                    >
                      {currentResult.isCorrect
                        ? "Correct. Nice work."
                        : "Not quite."}
                      <span className="ml-2 text-[13px] font-medium text-[var(--mp-muted)]">
                        {formatTime(currentResult.timeMs)}
                      </span>
                    </p>
                    {!currentResult.isCorrect && (
                      <div className="mt-1.5 text-[14.5px] text-[var(--mp-ink-2)]">
                        <span className="font-semibold">
                          Answer: {q.correct_answer}
                        </span>
                        {q.correct_answer_text &&
                          (rawHtml ? (
                            <SanitizedQuestionHtml
                              className="mt-1"
                              html={q.correct_answer_text}
                            />
                          ) : (
                            <span> · {q.correct_answer_text}</span>
                          ))}
                      </div>
                    )}
                    {q.rationale && (
                      <div className="mt-3 border-t border-black/[0.06] pt-3 text-[14.5px] leading-[1.6] text-[var(--mp-ink-2)]">
                        {rawHtml ? (
                          <SanitizedQuestionHtml html={q.rationale} />
                        ) : (
                          <p className="whitespace-pre-wrap">{q.rationale}</p>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {saveError && (
                <p
                  role="alert"
                  className="mt-3 text-[13px] font-medium"
                  style={{ color: HUES.orange.d }}
                >
                  {saveError}
                </p>
              )}
            </section>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Action bar */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--mp-line)] bg-white/90 backdrop-blur-xl"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto flex h-[68px] max-w-[1200px] items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            aria-label="Previous question"
            className="mp-press grid h-11 w-11 place-items-center rounded-full bg-[var(--mp-panel)] text-[var(--mp-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <p className="hidden flex-1 text-[12.5px] text-[var(--mp-muted)] md:block">
            {isSpr
              ? "Enter to check"
              : "A–D to choose · Enter to check · ← → to move"}
          </p>
          <div className="flex-1 md:hidden" />
          {!currentResult ? (
            <button
              type="button"
              onClick={() => {
                void submit();
                if (isSpr) sprInput.current?.blur();
              }}
              disabled={!selected.trim()}
              className="mp-btn mp-btn--ink mp-press min-w-[150px]"
            >
              Check answer
            </button>
          ) : reviewing ? (
            <button
              type="button"
              onClick={() => (isLast ? setReviewing(false) : goTo(index + 1))}
              className="mp-btn mp-btn--ink mp-press min-w-[150px]"
            >
              {isLast ? "Back to summary" : "Next"}{" "}
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={next}
              className="mp-btn mp-btn--ink mp-press min-w-[150px]"
              autoFocus
            >
              {isLast && frontier >= items.length
                ? "See results"
                : "Next question"}{" "}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </Shell>
  );
}

/* -------------------------------------------------------------------------- */

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mp min-h-dvh bg-[#fbfbfc] px-4 font-sans antialiased sm:px-6">
      {children}
    </main>
  );
}

function Summary({
  items,
  results,
  totalMs,
  onReview,
  onAgain,
  title,
  setupHref,
}: {
  items: Item[];
  results: Record<string, DailyResult>;
  totalMs: number;
  onReview: (index: number) => void;
  onAgain: () => void;
  title: string;
  setupHref?: string;
}) {
  const reduce = useReducedMotion();
  const correct = items.filter((i) => results[keyOf(i)]?.isCorrect).length;
  const pct = items.length ? correct / items.length : 0;
  const bySection = (section: DailySection) => {
    const list = items.filter((i) => i.section === section);
    return {
      total: list.length,
      right: list.filter((i) => results[keyOf(i)]?.isCorrect).length,
    };
  };
  const rwStats = bySection("Reading & Writing");
  const mathStats = bySection("Math");
  const headline =
    pct >= 0.9
      ? "Outstanding."
      : pct >= 0.7
        ? "Strong mix."
        : pct >= 0.5
          ? "Solid work."
          : "Every miss is a lesson.";
  const missed = items.length - correct;

  return (
    <Shell>
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="mx-auto max-w-[880px] pb-20 pt-10 md:pt-16"
      >
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="mp-eyebrow mb-3" style={{ color: HUES.orange.c }}>
              {title} complete
            </p>
            <h1 className="mp-display">
              {correct} of {items.length}. {headline}
            </h1>
            <p className="mp-lede mt-4 max-w-[30rem]">
              {missed > 0
                ? `Tap any question below to see what happened. ${missed === 1 ? "The one you missed is" : `The ${missed} you missed are`} also waiting in History.`
                : setupHref
                  ? "A perfect mix. Go again, or change the setup."
                  : "A perfect mix. Come back tomorrow for a new one, or go again now."}
            </p>
          </div>
          <Image
            src="/character/yoga-horse.png"
            alt=""
            width={160}
            height={160}
            className="hidden h-[150px] w-auto shrink-0 md:block"
          />
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="mp-card flex items-center gap-6 md:col-span-5">
            <MpRing
              value={pct}
              hue={pct >= 0.7 ? "green" : pct >= 0.5 ? "yellow" : "orange"}
              size={128}
              stroke={14}
            >
              <div>
                <span className="mp-num block text-[30px]">
                  {Math.round(pct * 100)}%
                </span>
                <span className="mt-1 block text-[12px] text-[var(--mp-muted)]">
                  correct
                </span>
              </div>
            </MpRing>
            <div className="text-[14px] leading-relaxed text-[var(--mp-muted)]">
              <p>
                <span className="font-semibold text-[var(--mp-ink)]">
                  {formatTime(totalMs)}
                </span>{" "}
                on questions
              </p>
              <p>
                <span className="font-semibold text-[var(--mp-ink)]">
                  {formatTime(items.length ? totalMs / items.length : 0)}
                </span>{" "}
                per question
              </p>
              <p className="mt-1 text-[12.5px]">
                The real test allows about 1:11 (R&amp;W) and 1:35 (Math).
              </p>
            </div>
          </div>
          <div className="mp-card space-y-5 md:col-span-7">
            {[
              { label: "Reading & Writing", s: rwStats, hue: "green" as const },
              { label: "Math", s: mathStats, hue: "blue" as const },
            ].map(({ label, s, hue }, i) => (
              <div key={label}>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className="flex items-center gap-2 text-[15px] font-semibold">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: HUES[hue].c }}
                    />
                    {label}
                  </span>
                  <span className="text-[15px] font-semibold tabular-nums">
                    {s.right}
                    <span className="text-[var(--mp-muted)]">/{s.total}</span>
                  </span>
                </div>
                <MpBar
                  value={s.total ? s.right / s.total : 0}
                  hue={hue}
                  delay={0.2 + i * 0.08}
                />
              </div>
            ))}
          </div>
        </div>

        <h2 className="mp-h2 mt-12">Your {items.length}.</h2>
        <ol className="mt-4 overflow-hidden rounded-[22px] bg-white shadow-[0_0_0_1px_var(--mp-line)]">
          {items.map((it, i) => {
            const r = results[keyOf(it)];
            const hue = SECTION_HUE[it.section];
            return (
              <li
                key={keyOf(it)}
                className="border-t border-[var(--mp-line)] first:border-t-0"
              >
                <button
                  type="button"
                  onClick={() => onReview(i)}
                  className="group flex w-full items-center gap-3.5 px-4 py-3 text-left outline-none transition-colors hover:bg-[var(--mp-panel)] focus-visible:bg-[var(--mp-panel)] active:bg-[#ececef] sm:px-5"
                >
                  <span className="w-6 shrink-0 text-[13px] font-semibold tabular-nums text-[var(--mp-faint)]">
                    {i + 1}
                  </span>
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
                    style={{
                      background: r?.isCorrect ? HUES.green.t : HUES.orange.t,
                      color: r?.isCorrect ? HUES.green.d : HUES.orange.d,
                    }}
                    aria-label={r?.isCorrect ? "Correct" : "Missed"}
                  >
                    {r?.isCorrect ? (
                      <Check className="h-4 w-4" strokeWidth={2.8} />
                    ) : (
                      <X className="h-4 w-4" strokeWidth={2.8} />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-semibold tracking-[-0.01em]">
                      {it.question.skill || it.question.domain}
                    </span>
                    <span className="flex items-center gap-1.5 text-[12.5px] text-[var(--mp-muted)]">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: hue.c }}
                      />
                      {it.section} · {it.question.difficulty}
                    </span>
                  </span>
                  <span className="shrink-0 text-[13px] tabular-nums text-[var(--mp-muted)]">
                    {r ? formatTime(r.timeMs) : ""}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--mp-faint)] transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onAgain}
            className="mp-btn mp-btn--ink mp-press"
          >
            <RotateCcw className="h-4 w-4" /> Practice another {items.length}
          </button>
          {setupHref && (
            <Link href={setupHref} className="mp-btn mp-btn--soft mp-press">
              Change setup
            </Link>
          )}
          <Link href="/overview" className="mp-btn mp-btn--soft mp-press">
            Back to Overview
          </Link>
          {missed > 0 && (
            <Link href="/history" className="mp-btn mp-btn--soft mp-press">
              Review in History
            </Link>
          )}
        </div>
      </motion.div>
    </Shell>
  );
}
