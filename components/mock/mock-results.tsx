"use client";

import { ShareCardButton } from "@/components/share/share-card-button";
import { CHOICE_KEYS, type MockResult, type PublicMockTest } from "@/lib/mock/types";
import { motion, useReducedMotion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MathLine } from "./math-line";
import { Sheet } from "./sheet";

const SPRING = { type: "spring", bounce: 0, duration: 1 } as const;

function ScoreRing({ score, total }: { score: number; total: number }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative mx-auto h-64 w-64 sm:h-72 sm:w-72">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="none" stroke="var(--mk-mist)" strokeWidth="9" />
        {score > 0 && (
          <motion.circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="var(--mk-blue)"
            strokeWidth="9"
            strokeLinecap="round"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: score / total }}
            transition={SPRING}
          />
        )}
      </svg>
      <p aria-hidden="true" className="absolute inset-0 grid place-content-center text-center">
        <span className="text-[5.5rem] font-semibold leading-none tracking-[-0.05em] tabular-nums">{score}</span>
        <span className="mt-1 text-[1.1875rem] text-[var(--mk-2)]">of {total}</span>
      </p>
    </div>
  );
}

export function MockResults({
  test,
  result,
  saved,
  uid,
  homeHref,
  onAgain,
}: {
  test: PublicMockTest;
  result: MockResult;
  saved: boolean;
  uid: string | null;
  homeHref: string;
  onAgain: () => void;
}) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  const trial = test.durationMin === null;
  const next = encodeURIComponent(trial ? "/try" : `/csca/${test.id.replace(/^csca-/, "")}`);
  const q = test.questions[at];
  const r = result.questions[at];

  return (
    <main className="mk mx-auto w-full max-w-[680px] px-5 pb-28 pt-6 font-sans sm:px-6">
      <Link href={homeHref} className="mk-press -ml-2 inline-flex min-h-11 items-center gap-0.5 pr-3 text-[17px] text-[var(--mk-blue)]">
        <ChevronLeft aria-hidden="true" className="h-6 w-6" />
        {trial ? "Practice" : "CSCA"}
      </Link>

      <section className="pt-8 text-center">
        <h1 ref={heading} tabIndex={-1} className="sr-only">
          {test.title}: {result.score} of {result.total} correct
        </h1>
        <ScoreRing score={result.score} total={result.total} />

        {uid ? (
          <p role={saved ? undefined : "alert"} className="mk-lede mx-auto mt-8 max-w-[26rem]">
            {saved ? "Saved to your account." : "We couldn't save this score. Refresh the page to try again."}
          </p>
        ) : (
          <>
            <h2 className="mt-9 text-[1.75rem] font-semibold leading-[1.14] tracking-[-0.022em]">Sign up to save your score</h2>
            <p className="mk-lede mx-auto mt-2 max-w-[24rem]">It&apos;s free, and this result will be waiting for you.</p>
          </>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          {!uid && (
            <Link href={`/signup?next=${next}`} className="mk-btn mk-btn--fill mk-press">
              Sign up
            </Link>
          )}
          <ShareCardButton
            className={`mk-btn mk-press ${uid ? "mk-btn--fill" : "mk-btn--quiet"}`}
            card={{
              label: trial ? "SAT practice" : "CSCA Mathematics",
              big: String(result.score),
              line: `of ${result.total} correct`,
              progress: result.score / result.total,
              fileName: `moriprep-${test.id}`,
            }}
          >
            Share
          </ShareCardButton>
          <button type="button" onClick={onAgain} className="mk-btn mk-btn--quiet mk-press">
            Start again
          </button>
        </div>
        {!uid && (
          <Link href={`/sign-in?next=${next}`} className="mt-3 inline-flex min-h-11 items-center px-4 text-[17px] text-[var(--mk-blue)]">
            I have an account
          </Link>
        )}
      </section>

      {!trial && (
        <section className="mt-16" aria-labelledby="mk-topics">
          <h2 id="mk-topics" className="mk-h2">Topics</h2>
          <ul className="mt-6 grid gap-6">
            {result.groups.map((g) => (
              <li key={g.name}>
                <div className="flex items-baseline justify-between gap-4 text-[17px] tracking-[-0.015em]">
                  <span className="font-medium">{g.name}</span>
                  <span className="tabular-nums text-[var(--mk-2)]">
                    {g.score} of {g.total}
                  </span>
                </div>
                <div aria-hidden="true" className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[var(--mk-mist)]">
                  <motion.div
                    className="h-full origin-left rounded-full bg-[var(--mk-blue)]"
                    initial={reduce ? false : { scaleX: 0 }}
                    animate={{ scaleX: g.score / g.total }}
                    transition={SPRING}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-16" aria-labelledby="mk-answers">
        <h2 id="mk-answers" className="mk-h2">Answers</h2>
        <p className="mt-1.5 text-[17px] leading-[1.47] text-[var(--mk-2)]">Tap a number to see the question.</p>
        <ol className={`mt-6 grid gap-2 ${result.total > 10 ? "grid-cols-6 sm:grid-cols-8" : "grid-cols-5"}`}>
          {result.questions.map((item, i) => (
            <li key={item.number}>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`Question ${item.number}, ${item.isCorrect ? "correct" : "missed"}`}
                onClick={() => {
                  setAt(i);
                  setOpen(true);
                }}
                className="mk-cell mk-press !content-center gap-1"
                style={{
                  background: item.isCorrect ? "var(--mk-green-t)" : "var(--mk-red-t)",
                  color: item.isCorrect ? "var(--mk-green)" : "var(--mk-red)",
                }}
              >
                {item.number}
                {item.isCorrect ? <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} /> : <X aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} />}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <Sheet open={open} onClose={() => setOpen(false)} title={`Question ${q.number}`}>
        <p className="mk-question mk-question--long whitespace-pre-line">
          <MathLine text={q.question} />
        </p>
        <ul className="mt-6 grid gap-2">
          {CHOICE_KEYS.map((key) => {
            const right = key === r.correct;
            const mine = key === r.chosen;
            return (
              <li
                key={key}
                className="flex min-h-14 items-center gap-4 rounded-2xl px-4 py-3 text-[17px] leading-[1.35]"
                style={{
                  background: right ? "var(--mk-green-t)" : mine ? "var(--mk-red-t)" : "var(--mk-mist)",
                }}
              >
                <span className="w-4 shrink-0 text-[15px] font-semibold opacity-60">{key}</span>
                <span className="min-w-0 flex-1">
                  <MathLine text={q.choices[key]} />
                </span>
                {(right || mine) && (
                  <span className="shrink-0 text-[15px] font-semibold" style={{ color: right ? "var(--mk-green)" : "var(--mk-red)" }}>
                    {right ? (mine ? "You got it" : "Correct answer") : "Your answer"}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {!r.chosen && <p className="mt-4 text-[15px] text-[var(--mk-2)]">You left this one blank.</p>}
        <div className="mt-6 flex items-center justify-between">
          <button type="button" aria-label="Previous question" disabled={at === 0} onClick={() => setAt(at - 1)} className="mk-btn mk-btn--quiet mk-press !w-12 !px-0">
            <ChevronLeft aria-hidden="true" className="h-6 w-6" />
          </button>
          <button type="button" aria-label="Next question" disabled={at === result.total - 1} onClick={() => setAt(at + 1)} className="mk-btn mk-btn--quiet mk-press !w-12 !px-0">
            <ChevronRight aria-hidden="true" className="h-6 w-6" />
          </button>
        </div>
      </Sheet>
    </main>
  );
}
