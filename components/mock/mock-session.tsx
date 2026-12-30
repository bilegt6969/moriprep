"use client";

import AnswerChoices from "@/components/dsat/question-rush/AnswerChoices";
import { FOOTER_BUTTON, SessionFrame } from "@/components/dsat/question-rush/SessionFrame";
import { HUES } from "@/components/mp/kit";
import { CHOICE_KEYS, type ChoiceKey, type PublicMockTest } from "@/lib/mock/types";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import "@/components/mp/mp.css";
import { MathLine } from "./math-line";
import "./mock.css";
import { MockResults } from "./mock-results";
import { Sheet } from "./sheet";
import { useMockRun } from "./use-mock-run";

const NONE: ReadonlySet<string> = new Set();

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
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [crossOut, setCrossOut] = useState(false);
  const [eliminated, setEliminated] = useState<Record<number, Set<string>>>({});
  const heading = useRef<HTMLHeadingElement>(null);

  const count = test.questions.length;
  const q = test.questions[index];
  const over = left === 0;
  const blank = run ? count - Object.keys(run.answers).length : count;

  const go = (to: number) => {
    if (to < 0 || to >= count) return;
    setIndex(to);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };
  const finish = () => (blank && !over ? setFinishing(true) : handIn());

  // Marking failed: say so where the button is.
  useEffect(() => {
    if (error) setFinishing(true);
  }, [error]);

  // A-D picks an answer and the arrows move, unless a sheet is open.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (phase !== "running" || finishing || e.metaKey || e.ctrlKey || e.altKey) return;
    const letter = e.key.toUpperCase() as ChoiceKey;
    if (CHOICE_KEYS.includes(letter)) answer(q.number, letter);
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
      setIndex(0);
      setFinishing(false);
      setEliminated({});
      start();
    };
    return <MockResults test={test} result={graded.result} saved={graded.saved} uid={uid} homeHref={homeHref} onAgain={again} />;
  }

  if (phase === "ready") {
    return (
      <main className="mp grid min-h-dvh place-items-center bg-white px-5 py-16 font-sans antialiased sm:px-8">
        <div className="flex w-full max-w-[880px] items-end justify-between gap-8">
          <div>
            <p className="mp-eyebrow mb-3" style={{ color: HUES.purple.c }}>
              {test.title}
            </p>
            <h1 className="mp-display">
              {count} questions,
              <br />
              {test.durationMin} minutes.
            </h1>
            <p className="mp-lede mt-4 max-w-[30rem]">{intro}</p>
            <div className="mt-7 flex flex-wrap gap-2">
              <button type="button" onClick={start} className="mp-btn mp-btn--ink mp-press">
                Start the test
              </button>
              <Link href={homeHref} className="mp-btn mp-btn--soft mp-press">
                Not now
              </Link>
            </div>
          </div>
          <Image src="/character/student.png" alt="" width={190} height={190} priority className="pointer-events-none hidden w-[170px] shrink-0 select-none md:block" />
        </div>
      </main>
    );
  }

  if (phase !== "running" || !run) {
    return (
      <main className="mp grid min-h-dvh place-items-center font-sans" aria-busy="true">
        <p role="status" className="mp-lede">
          {phase === "marking" ? "Marking your answers…" : "Loading…"}
        </p>
      </main>
    );
  }

  const shortTitle = test.durationMin === null ? test.title : "CSCA Mathematics";

  return (
    <>
      <SessionFrame
        title={shortTitle}
        onBack={() => router.push(homeHref)}
        backLabel="Leave"
        time={left === null ? undefined : clock(left)}
        timeLow={left !== null && left < 5 * 60_000}
        headerRight={
          <button type="button" onClick={finish} className={FOOTER_BUTTON}>
            Hand in
          </button>
        }
        index={index}
        heading={heading}
        marked={run.flagged.includes(q.number)}
        onToggleMark={() => toggleFlag(q.number)}
        crossOut={crossOut}
        onToggleCrossOut={() => setCrossOut(!crossOut)}
        nav={test.questions.map((item) => {
          const answered = run.answers[item.number] !== undefined;
          const marked = run.flagged.includes(item.number);
          return {
            key: item.number,
            tone: answered ? "answered" : "idle",
            marked,
            label: `Question ${item.number}${answered ? ", answered" : ""}${marked ? ", marked for review" : ""}`,
          } as const;
        })}
        navTitle={blank ? `${blank} left to answer` : "All answered"}
        onNavigate={go}
        onPrevious={() => go(index - 1)}
        previousDisabled={index === 0}
        onNext={() => (index === count - 1 ? finish() : go(index + 1))}
        nextLabel={index === count - 1 ? "See score" : "Next"}
      >
        <p className="mock-math mb-6 whitespace-pre-line text-[17px] sm:text-[19px] font-serif text-[#1C1C1E] leading-relaxed">
          <MathLine text={q.question} />
        </p>
        <AnswerChoices
          key={q.number}
          choices={q.choices}
          // The answer key stays on the server until the test is handed in.
          correctAnswer=""
          selectedAnswer=""
          highlightedAnswer={run.answers[q.number] ?? ""}
          eliminatedChoices={eliminated[q.number] ?? NONE}
          wrongAnswers={NONE}
          // Hides "Check": a test is only marked at the end.
          showExplanation
          isCrossOutMode={crossOut}
          onAnswerHighlight={(key) => answer(q.number, key as ChoiceKey)}
          onAnswerSubmit={() => {}}
          onToggleElimination={(event, key) => {
            event.stopPropagation();
            setEliminated((all) => {
              const next = new Set(all[q.number]);
              if (!next.delete(key)) next.add(key);
              return { ...all, [q.number]: next };
            });
          }}
          renderChoice={(_, value) => (
            <span className="mock-math min-w-0">
              <MathLine text={value} />
            </span>
          )}
        />
      </SessionFrame>

      <Sheet
        open={finishing}
        onClose={() => setFinishing(false)}
        title={error ? "That didn't go through" : `${blank} ${blank === 1 ? "question is" : "questions are"} blank`}
      >
        <p className="mp-lede">
          {error ? `${error} Your answers are safe on this device.` : "A blank counts as a miss. You can still go back and answer."}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={handIn} className="mp-btn mp-btn--ink mp-press">
            {error ? "Try again" : "Hand in now"}
          </button>
          {!over && (
            <button type="button" onClick={() => setFinishing(false)} className="mp-btn mp-btn--soft mp-press">
              Keep working
            </button>
          )}
        </div>
      </Sheet>
    </>
  );
}
