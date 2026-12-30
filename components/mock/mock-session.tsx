"use client";

import { CHOICE_KEYS, type ChoiceKey, type PublicMockTest } from "@/lib/mock/types";
import { motion, useReducedMotion } from "framer-motion";
import { Bookmark, ChevronLeft, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MathLine } from "./math-line";
import "./mock.css";
import { MockResults } from "./mock-results";
import { Sheet } from "./sheet";
import { useMockRun } from "./use-mock-run";

const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function MockSession({
  test,
  homeHref,
  intro,
}: {
  test: PublicMockTest;
  homeHref: string;
  /** Shown before the clock starts. Without it the test opens straight away. */
  intro?: string;
}) {
  const { uid, phase, run, graded, error, left, start, handIn, answer, toggleFlag } = useMockRun(test, !!intro);
  const reduce = useReducedMotion();
  const [{ index, dir }, setPlace] = useState({ index: 0, dir: 0 });
  const [sheet, setSheet] = useState<"questions" | "finish" | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const count = test.questions.length;
  const q = test.questions[index];
  const over = left === 0;
  const blank = run ? count - Object.keys(run.answers).length : count;

  const go = (to: number) => {
    if (to < 0 || to >= count) return;
    setPlace({ index: to, dir: Math.sign(to - index) });
    setSheet(null);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };
  const finish = () => (blank && !over ? setSheet("finish") : handIn());

  // Marking failed: say so where the button is.
  useEffect(() => {
    if (error) setSheet("finish");
  }, [error]);

  // A-D picks an answer and the arrows move, unless a sheet is open.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (phase !== "running" || sheet || e.metaKey || e.ctrlKey || e.altKey) return;
    const letter = e.key.toUpperCase() as ChoiceKey;
    if (CHOICE_KEYS.includes(letter)) answer(q.number, letter);
    // Inside the answers the arrows already move between choices.
    else if ((e.target as HTMLElement)?.tagName === "INPUT") return;
    else if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "ArrowLeft") go(index - 1);
  };
  useEffect(() => {
    const listen = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  if (phase === "done" && graded) {
    const again = () => {
      setPlace({ index: 0, dir: 0 });
      setSheet(null);
      start();
    };
    return <MockResults test={test} result={graded.result} saved={graded.saved} uid={uid} homeHref={homeHref} onAgain={again} />;
  }

  if (phase === "ready") {
    return (
      <main className="mk flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center font-sans">
        <h1 className="mk-title">
          {count} questions.
          <br />
          {test.durationMin} minutes.
        </h1>
        <p className="mk-lede mt-5 max-w-[30rem]">{intro}</p>
        <button type="button" onClick={start} className="mk-btn mk-btn--fill mk-press mt-10">
          Start the test
        </button>
        <Link href={homeHref} className="mt-3 inline-flex min-h-11 items-center px-4 text-[17px] text-[var(--mk-blue)]">
          Not now
        </Link>
      </main>
    );
  }

  if (phase !== "running" || !run) {
    return (
      <main className="mk grid min-h-dvh place-items-center font-sans" aria-busy="true">
        <p role="status" className="text-[17px] text-[var(--mk-2)]">
          {phase === "marking" ? "Marking your answers…" : "Loading…"}
        </p>
      </main>
    );
  }

  const flagged = run.flagged.includes(q.number);
  const long = q.question.length > 130;

  return (
    <div className="mk min-h-dvh bg-white font-sans">
      <header className="mk-bar fixed inset-x-0 top-0 z-30 grid h-16 grid-cols-[1fr_auto_1fr] items-center px-3 sm:px-5">
        <Link href={homeHref} aria-label="Leave the test" className="mk-press grid h-11 w-11 place-items-center rounded-full">
          <X aria-hidden="true" className="h-[22px] w-[22px]" strokeWidth={2} />
        </Link>
        {left === null ? (
          <p className="text-[17px] font-semibold tracking-[-0.015em]">{test.title}</p>
        ) : (
          <p className="text-[20px] font-semibold tabular-nums tracking-[-0.01em]" style={{ color: left < 5 * 60_000 ? "var(--mk-red)" : undefined }}>
            <span className="sr-only">Time left </span>
            {clock(left)}
          </p>
        )}
        <button type="button" onClick={finish} className="mk-press min-h-11 justify-self-end rounded-full px-3 text-[17px] font-medium text-[var(--mk-blue)]">
          Hand in
        </button>
      </header>

      <main className="mx-auto w-full max-w-[680px] overflow-x-clip px-5 pb-40 pt-24 sm:px-6 sm:pt-32">
        <motion.div
          key={q.number}
          initial={dir === 0 ? false : reduce ? { opacity: 0 } : { opacity: 0, x: dir * 36 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, x: 0 }}
          transition={reduce ? { duration: 0.15 } : { type: "spring", bounce: 0, duration: 0.35 }}
        >
          <div className="flex min-h-11 items-center justify-between gap-4">
            <h1 ref={heading} tabIndex={-1} className="text-[17px] font-medium text-[var(--mk-2)]">
              Question {index + 1}
            </h1>
            {count > 10 && (
              <button
                type="button"
                aria-pressed={flagged}
                aria-label="Mark for later"
                onClick={() => toggleFlag(q.number)}
                className="mk-press -mr-2.5 grid h-11 w-11 place-items-center rounded-full"
                style={{ color: flagged ? "var(--mk-blue)" : "var(--mk-2)" }}
              >
                <Bookmark aria-hidden="true" className="h-[22px] w-[22px]" strokeWidth={1.9} fill={flagged ? "currentColor" : "none"} />
              </button>
            )}
          </div>

          <fieldset disabled={over} className="mt-3">
            <legend className={`mk-question whitespace-pre-line ${long ? "mk-question--long" : ""}`}>
              <MathLine text={q.question} />
            </legend>
            <div className="mt-9 grid gap-2.5">
              {CHOICE_KEYS.map((key) => {
                const on = run.answers[q.number] === key;
                return (
                  <label key={key} data-on={on} className="mk-row mk-press">
                    <input
                      type="radio"
                      name={`q${q.number}`}
                      value={key}
                      checked={on}
                      onChange={() => answer(q.number, key)}
                      className="sr-only"
                    />
                    <span className="w-5 shrink-0 text-[15px] font-semibold" style={{ opacity: on ? 0.8 : 0.5 }}>
                      {key}
                    </span>
                    <span className="min-w-0">
                      <MathLine text={q.choices[key]} />
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </motion.div>
      </main>

      <nav aria-label="Move between questions" className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mk-dock pointer-events-auto flex items-center gap-1 rounded-full p-1.5">
          <button type="button" aria-label="Previous question" disabled={index === 0} onClick={() => go(index - 1)} className="mk-press grid h-12 w-12 place-items-center rounded-full disabled:opacity-25">
            <ChevronLeft aria-hidden="true" className="h-6 w-6" />
          </button>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setSheet("questions")}
            className="mk-press h-12 min-w-28 rounded-full px-4 text-[17px] font-semibold tabular-nums tracking-[-0.015em]"
          >
            {index + 1} of {count}
          </button>
          {index === count - 1 ? (
            <button type="button" onClick={finish} className="mk-btn mk-btn--fill mk-press !px-5">
              See score
            </button>
          ) : (
            <button type="button" aria-label="Next question" onClick={() => go(index + 1)} className="mk-press grid h-12 w-12 place-items-center rounded-full bg-[var(--mk-blue)] text-white">
              <ChevronRight aria-hidden="true" className="h-6 w-6" />
            </button>
          )}
        </div>
      </nav>

      <Sheet open={sheet === "questions"} onClose={() => setSheet(null)} title={blank ? `${blank} left to answer` : "All answered"}>
        <ol className="grid grid-cols-6 gap-2 pt-1 sm:grid-cols-8">
          {test.questions.map((item, i) => {
            const answered = run.answers[item.number] !== undefined;
            const marked = run.flagged.includes(item.number);
            return (
              <li key={item.number}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === index ? "step" : undefined}
                  aria-label={`Question ${item.number}${answered ? ", answered" : ""}${marked ? ", marked for later" : ""}`}
                  className="mk-cell mk-press"
                  style={{
                    background: answered ? "var(--mk-blue)" : undefined,
                    color: answered ? "#fff" : undefined,
                    boxShadow: i === index ? "0 0 0 2px #fff, 0 0 0 4px var(--mk-ink)" : undefined,
                  }}
                >
                  {item.number}
                  {marked && <Bookmark aria-hidden="true" className="absolute right-1 top-1 h-3 w-3" fill="currentColor" />}
                </button>
              </li>
            );
          })}
        </ol>
      </Sheet>

      <Sheet
        open={sheet === "finish"}
        onClose={() => setSheet(null)}
        title={error ? "That didn't go through" : `${blank} ${blank === 1 ? "question is" : "questions are"} blank`}
      >
        <p className="text-[17px] leading-[1.47] text-[var(--mk-2)]">
          {error ? `${error} Your answers are safe on this device.` : "A blank counts as a miss. You can still go back and answer."}
        </p>
        <div className="mt-6 grid gap-2.5">
          <button type="button" onClick={handIn} className="mk-btn mk-btn--fill mk-press">
            {error ? "Try again" : "Hand in now"}
          </button>
          {!over && (
            <button type="button" onClick={() => setSheet(null)} className="mk-btn mk-btn--quiet mk-press">
              Keep working
            </button>
          )}
        </div>
      </Sheet>
    </div>
  );
}
