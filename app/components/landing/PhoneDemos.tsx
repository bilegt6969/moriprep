"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { Check, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/* Apple default: critically damped spring, no overshoot. */
const settle = { type: "spring" as const, bounce: 0, duration: 0.4 };

export const HUES = {
  practice: "#0a7cff",
  learn: "#1fb35b",
  review: "#f5730a",
} as const;

/* -------------------------------------------------------------------------- */
/*  Practice — answer a real question                                          */
/* -------------------------------------------------------------------------- */

const CHOICES = ["3", "5", "15", "25"];
const CORRECT = 1;

export function PracticeDemo() {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const right = picked === CORRECT;

  return (
    <div className="flex h-full flex-col px-4 pt-1">
      <div className="flex items-center justify-between text-[0.6875rem] font-medium text-[#8a8580]">
        <span className="tabular-nums">Question 7 of 10</span>
        <span
          className="rounded-full px-2 py-0.5"
          style={{ background: "#eaf3ff", color: HUES.practice }}
        >
          Algebra
        </span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#efece8]">
        <motion.div
          className="h-full origin-left rounded-full"
          style={{ background: HUES.practice }}
          initial={false}
          animate={{ scaleX: answered ? 0.8 : 0.7 }}
          transition={settle}
        />
      </div>

      <p className="mt-3 text-[0.9375rem] font-medium leading-snug tracking-[-0.01em] text-[#121212]">
        If 3x + 5 = 20, what is the value of x?
      </p>

      <div
        role="radiogroup"
        aria-label="Answer choices"
        className="mt-3 flex flex-col gap-1.5"
      >
        {CHOICES.map((choice, i) => {
          const isPicked = picked === i;
          const isCorrect = i === CORRECT;
          const showRight = answered && isCorrect;
          const showWrong = answered && isPicked && !isCorrect;
          return (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={isPicked}
              aria-disabled={answered}
              onClick={() => !answered && setPicked(i)}
              className="lp-press flex h-9 items-center gap-2.5 rounded-xl border px-2.5 text-left text-[0.875rem] tracking-[-0.01em] transition-[background-color,border-color,color] duration-200"
              style={{
                borderColor: showRight
                  ? HUES.learn
                  : showWrong
                    ? "#ef4444"
                    : "#e9e6e1",
                background: showRight
                  ? "#eafaf0"
                  : showWrong
                    ? "#fff1f1"
                    : "#fff",
                color: answered && !showRight && !showWrong ? "#a8a29e" : "#121212",
              }}
            >
              <span
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[0.6875rem] font-semibold transition-colors duration-200"
                style={{
                  borderColor: showRight
                    ? HUES.learn
                    : showWrong
                      ? "#ef4444"
                      : "#d6d2cc",
                  background: showRight
                    ? HUES.learn
                    : showWrong
                      ? "#ef4444"
                      : "transparent",
                  color: showRight || showWrong ? "#fff" : "#57534e",
                }}
              >
                {showRight ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                ) : showWrong ? (
                  <X className="h-3.5 w-3.5" strokeWidth={3} />
                ) : (
                  "ABCD"[i]
                )}
              </span>
              {choice}
            </button>
          );
        })}
      </div>

      {/* Explanation grows open; grid-rows keeps it interruptible. */}
      <div
        className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
        style={{
          gridTemplateRows: answered ? "1fr" : "0fr",
          opacity: answered ? 1 : 0,
        }}
        aria-live="polite"
      >
        <div className="overflow-hidden" inert={!answered}>
          <div className="mt-2.5 rounded-xl bg-[#f6f5f3] p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[0.75rem] font-semibold text-[#121212]">
                {right ? "Correct." : "Not quite."}
              </p>
              <button
                type="button"
                onClick={() => setPicked(null)}
                className="lp-press -my-1 inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#121212] px-2.5 text-[0.6875rem] font-medium text-white"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={2.5} />
                Try again
              </button>
            </div>
            <p className="mt-1 text-[0.75rem] leading-snug text-[#57534e]">
              Subtract 5 from both sides to get 3x = 15, then divide by 3.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Learn — segmented control with a sliding thumb                             */
/* -------------------------------------------------------------------------- */

const LESSONS = {
  rw: [
    { title: "Words in Context", meta: "12 min", progress: 1 },
    { title: "Transitions", meta: "9 min", progress: 0.6 },
    { title: "Boundaries", meta: "14 min", progress: 0.25 },
    { title: "Central Ideas", meta: "11 min", progress: 0 },
  ],
  math: [
    { title: "Linear equations", meta: "10 min", progress: 1 },
    { title: "Systems of equations", meta: "13 min", progress: 0.45 },
    { title: "Percentages", meta: "8 min", progress: 0.1 },
    { title: "Circles", meta: "15 min", progress: 0 },
  ],
} as const;

type Track = keyof typeof LESSONS;

export function LearnDemo() {
  const [track, setTrack] = useState<Track>("rw");
  const reduce = useReducedMotion();

  return (
    <div className="flex h-full flex-col px-4 pt-1">
      <p className="text-[1.25rem] font-semibold tracking-[-0.02em] text-[#121212]">
        Lessons
      </p>

      <div
        role="tablist"
        aria-label="Lesson track"
        className="relative mt-3 grid grid-cols-2 rounded-[0.7rem] bg-[#f1efec] p-0.5"
      >
        {(
          [
            ["rw", "Reading"],
            ["math", "Math"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={track === key}
            onClick={() => setTrack(key)}
            className="relative z-10 h-8 rounded-[0.6rem] text-[0.75rem] font-medium tracking-[-0.01em] transition-colors duration-200"
            style={{ color: track === key ? "#121212" : "#8a8580" }}
          >
            {track === key && (
              <motion.span
                layoutId="learn-thumb"
                className="absolute inset-0 -z-10 rounded-[0.6rem] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.08),0_2px_8px_-2px_rgba(0,0,0,0.08)]"
                transition={reduce ? { duration: 0 } : settle}
              />
            )}
            {label}
          </button>
        ))}
      </div>

      <div className="relative mt-3 flex-1">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.ul
            key={track}
            role="tabpanel"
            className="flex flex-col"
            initial={{ opacity: 0, x: track === "math" ? 12 : -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: track === "math" ? -12 : 12 }}
            transition={reduce ? { duration: 0.15 } : settle}
          >
            {LESSONS[track].map((lesson) => (
              <li
                key={lesson.title}
                className="flex items-center gap-3 border-b border-[#f1efec] py-2.5 last:border-0"
              >
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
                  style={{
                    background: lesson.progress === 1 ? HUES.learn : "#eafaf0",
                    color: lesson.progress === 1 ? "#fff" : HUES.learn,
                  }}
                >
                  {lesson.progress === 1 ? (
                    <Check className="h-4 w-4" strokeWidth={3} />
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M3 1.8v8.4L10 6 3 1.8Z" fill="currentColor" />
                    </svg>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.8125rem] font-medium tracking-[-0.01em] text-[#121212]">
                    {lesson.title}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#efece8]">
                      <div
                        className="h-full origin-left rounded-full"
                        style={{
                          background: HUES.learn,
                          transform: `scaleX(${lesson.progress})`,
                        }}
                      />
                    </div>
                    <span className="text-[0.625rem] tabular-nums text-[#8a8580]">
                      {lesson.meta}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </motion.ul>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Review — score ring fills once when it scrolls into view                   */
/* -------------------------------------------------------------------------- */

const DOMAINS = [
  { name: "Information and Ideas", value: 72 },
  { name: "Craft and Structure", value: 58 },
  { name: "Standard English Conventions", value: 81 },
  { name: "Expression of Ideas", value: 66 },
];
const SCORE = 1420;
const RING = (SCORE - 400) / 1200;

export function ReviewDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const progress = useMotionValue(0);
  const score = useTransform(progress, (p) => Math.round(400 + p * 1200));

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      progress.set(RING);
      return;
    }
    const controls = animate(progress, RING, {
      duration: 1.4,
      ease: [0.23, 1, 0.32, 1],
    });
    return () => controls.stop();
  }, [inView, progress, reduce]);

  return (
    <div ref={ref} className="flex h-full flex-col px-4 pt-1">
      <p className="text-[1.25rem] font-semibold tracking-[-0.02em] text-[#121212]">
        Progress
      </p>

      <div className="mt-3 flex items-center gap-4 rounded-2xl bg-[#fff6ee] p-3.5">
        <div className="relative h-[4.5rem] w-[4.5rem] shrink-0">
          <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="36" cy="36" r="30" fill="none" stroke="#fde4cf" strokeWidth="7" />
            <motion.circle
              cx="36"
              cy="36"
              r="30"
              fill="none"
              stroke={HUES.review}
              strokeWidth="7"
              strokeLinecap="round"
              style={{ pathLength: progress }}
            />
          </svg>
        </div>
        <div>
          <p className="text-[0.6875rem] font-medium text-[#a0522d]">
            Predicted score
          </p>
          <motion.p
            className="text-[1.75rem] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[#121212]"
            aria-label={`Predicted score ${SCORE}`}
          >
            {score}
          </motion.p>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        {[
          ["Reading and Writing", 720],
          ["Math", 700],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-[#f6f5f3] px-3 py-2">
            <p className="truncate text-[0.625rem] text-[#8a8580]">{label}</p>
            <p className="text-[0.9375rem] font-semibold tabular-nums tracking-[-0.02em] text-[#121212]">
              {value}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[0.75rem] font-semibold text-[#121212]">
        Accuracy by domain
      </p>
      <ul className="mt-2 flex flex-col gap-2.5">
        {DOMAINS.map((d, i) => (
          <li key={d.name}>
            <div className="flex justify-between text-[0.6875rem] tracking-[-0.005em]">
              <span className="truncate text-[#57534e]">{d.name}</span>
              <span className="tabular-nums text-[#121212]">{d.value}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#f1efec]">
              <motion.div
                className="h-full origin-left rounded-full"
                style={{ background: d.value < 60 ? "#ef4444" : HUES.review }}
                initial={{ scaleX: reduce ? d.value / 100 : 0 }}
                animate={inView ? { scaleX: d.value / 100 } : undefined}
                transition={{
                  duration: 0.9,
                  ease: [0.23, 1, 0.32, 1],
                  delay: reduce ? 0 : 0.25 + [0, 0.06, 0.1, 0.13][i],
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
