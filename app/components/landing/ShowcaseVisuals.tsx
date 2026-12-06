"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bookmark, Calculator, Check, ChevronUp, Download } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

const easeOut = [0.23, 1, 0.32, 1] as const;
const sheet = { type: "spring" as const, bounce: 0, duration: 0.45 };

/** Cross-fade between states with a little blur, so two states never read as
 *  two objects. Both states share one grid cell, so nothing jumps. */
export function Swap({
  id,
  children,
}: {
  id: string | number;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="grid h-full w-full place-items-center [&>*]:[grid-area:1/1]">
      <AnimatePresence initial={false}>
        <motion.div
          key={id}
          className="grid h-full w-full place-items-center"
          initial={
            reduce
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.98, filter: "blur(6px)" }
          }
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={
            reduce
              ? { opacity: 0, transition: { duration: 0.15 } }
              : {
                  opacity: 0,
                  scale: 1.01,
                  filter: "blur(6px)",
                  transition: { duration: 0.2, ease: easeOut },
                }
          }
          transition={{ duration: 0.38, ease: easeOut }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ========================================================================== */
/*  Seamless: the question in the test's own split-screen layout              */
/* ========================================================================== */

type Item = {
  section: "Reading and Writing" | "Math";
  passage?: string;
  prompt: string;
  choices: string[];
  answer: number;
  why: string;
};

// Original sample items, one per domain, in the same order as the chips.
const ITEMS: Item[] = [
  {
    section: "Reading and Writing",
    passage:
      "Rooftop hives in Ulaanbaatar often outproduce rural ones. Researchers suggest the reason is timing: city gardens bloom one after another all summer, so bees never run short of nectar.",
    prompt: "Which choice best states the main idea of the text?",
    choices: [
      "City bees fly farther to forage.",
      "Steady blooms help city hives thrive.",
      "Rural hives are in decline.",
      "Gardens attract fewer pests.",
    ],
    answer: 1,
    why: "The text links the hives' output to gardens blooming in sequence, so the steady supply of flowers is the main idea.",
  },
  {
    section: "Math",
    prompt: "If 4x − 7 = 21, what is the value of x?",
    choices: ["3.5", "7", "14", "28"],
    answer: 1,
    why: "Add 7 to both sides to get 4x = 28, then divide by 4: x = 7.",
  },
  {
    section: "Reading and Writing",
    passage:
      "The steppe's grasses, which recover quickly after grazing, ______ the region's herds through the long winter.",
    prompt:
      "Which choice completes the text so that it conforms to the conventions of Standard English?",
    choices: ["sustain", "sustains", "sustaining", "to sustain"],
    answer: 0,
    why: "The subject is the plural “grasses,” and the sentence needs a main verb, so “sustain” is correct.",
  },
  {
    section: "Math",
    prompt: "f(x) = x² − 6x + 5. What is the minimum value of f?",
    choices: ["−5", "−4", "3", "5"],
    answer: 1,
    why: "The vertex is at x = 3, and f(3) = 9 − 18 + 5 = −4.",
  },
  {
    section: "Math",
    prompt:
      "Of 250 students surveyed, 40% study before school. How many students is that?",
    choices: ["60", "100", "125", "150"],
    answer: 1,
    why: "40% of 250 is 0.4 × 250 = 100.",
  },
  {
    section: "Math",
    prompt: "A circle has an area of 49π square units. What is its radius?",
    choices: ["7", "14", "24.5", "49"],
    answer: 0,
    why: "πr² = 49π, so r² = 49 and r = 7.",
  },
];

function Timer({ running }: { running: boolean }) {
  const [s, setS] = useState(31 * 60 + 42);
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(
      () => setS((v) => (v > 0 ? v - 1 : 32 * 60)),
      1000,
    );
    return () => window.clearInterval(t);
  }, [running]);
  return (
    <span className="tabular-nums">
      {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
    </span>
  );
}

function Question({ item, n, auto }: { item: Item; n: number; auto: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  const reduce = useReducedMotion();

  // While the row plays itself, answer for the visitor after a beat.
  useEffect(() => {
    if (!auto || picked !== null) return;
    const t = window.setTimeout(() => setPicked(item.answer), 1500);
    return () => window.clearTimeout(t);
  }, [auto, picked, item.answer]);

  const done = picked !== null;
  const right = picked === item.answer;

  return (
    <div className="lp-q">
      {item.passage && (
        <div className="lp-q__passage">
          <p>{item.passage}</p>
        </div>
      )}
      <div
        className={item.passage ? "lp-q__pane" : "lp-q__pane lp-q__pane--solo"}
      >
        <div className="flex items-center gap-2 border-b border-dashed border-black/15 pb-1.5">
          <span className="grid h-5 min-w-5 place-items-center rounded-[0.25rem] bg-[#121212] px-1 text-[0.6875rem] font-semibold text-white">
            {n}
          </span>
          <span className="inline-flex items-center gap-1 text-[0.6875rem] text-[#57534e]">
            <Bookmark className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
            Mark for review
          </span>
          {item.section === "Math" && (
            <span className="ml-auto inline-flex items-center gap-1 text-[0.6875rem] text-[#8a8580]">
              <Calculator
                className="h-3 w-3"
                strokeWidth={2}
                aria-hidden="true"
              />
              Desmos
            </span>
          )}
        </div>
        <p className="mt-2 text-[0.8125rem] leading-[1.45] text-[#121212]">
          {item.prompt}
        </p>
        <ul
          className="mt-2.5 flex flex-col gap-1.5"
          role="radiogroup"
          aria-label="Answer choices"
        >
          {item.choices.map((c, i) => {
            const isPicked = picked === i;
            const isAnswer = done && i === item.answer;
            const state = isAnswer ? "right" : isPicked ? "wrong" : "idle";
            return (
              <li key={c}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={isPicked}
                  disabled={done}
                  onClick={() => setPicked(i)}
                  className="lp-choice"
                  data-state={state}
                >
                  <span className="lp-choice__letter">
                    {isAnswer ? (
                      <Check
                        className="h-2.5 w-2.5"
                        strokeWidth={3.5}
                        aria-hidden="true"
                      />
                    ) : (
                      "ABCD"[i]
                    )}
                  </span>
                  <span className="min-w-0 text-left">{c}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Explanation sheet rises from the bottom edge, like a system sheet */}
      <AnimatePresence>
        {done && (
          <motion.div
            className="lp-q__sheet"
            initial={reduce ? { opacity: 0 } : { y: "105%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "105%" }}
            transition={sheet}
            role="status"
          >
            <span
              aria-hidden="true"
              className="mx-auto mb-2 block h-1 w-8 rounded-full bg-black/15"
            />
            <div className="flex items-center justify-between gap-2">
              <p
                className="text-[0.8125rem] font-semibold"
                style={{ color: right ? "#16773a" : "#c2410c" }}
              >
                {right
                  ? "Correct"
                  : `Not quite. The answer is ${"ABCD"[item.answer]}.`}
              </p>
              <button
                type="button"
                onClick={() => setPicked(null)}
                className="lp-press rounded-full bg-black/[0.05] px-2.5 py-1 text-[0.6875rem] font-medium text-[#121212]"
              >
                Try again
              </button>
            </div>
            <p className="mt-1 text-[0.75rem] leading-[1.45] text-[#57534e]">
              {item.why}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** A tablet that bleeds off the tile's edge, running the question bank. */
export function PracticeTablet({
  index,
  auto,
}: {
  index: number;
  auto: boolean;
}) {
  const item = ITEMS[index];
  return (
    <div className="lp-tablet" role="group" aria-label="Practice question demo">
      <div className="lp-tablet__screen">
        <div className="lp-tablet__bar">
          <div className="min-w-0">
            <p className="truncate text-[0.6875rem] font-semibold text-[#121212]">
              Section 1, Module 1
            </p>
            <p className="truncate text-[0.625rem] text-[#8a8580]">
              {item.section}
            </p>
          </div>
          <p className="text-[0.875rem] font-semibold text-[#121212]">
            <Timer running={auto} />
          </p>
          <span className="justify-self-end rounded-full bg-black/[0.05] px-2 py-0.5 text-[0.625rem] font-medium text-[#57534e]">
            Hide
          </span>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <Swap id={index}>
            <Question key={index} item={item} n={index + 7} auto={auto} />
          </Swap>
        </div>
        <div className="lp-tablet__foot">
          <span className="text-[0.625rem] text-[#8a8580]">Mori Prep</span>
          <span className="inline-flex items-center gap-1 rounded-[0.4rem] bg-[#121212] px-2 py-1 text-[0.625rem] font-semibold text-white">
            Question {index + 7} of 27
            <ChevronUp
              className="h-3 w-3"
              strokeWidth={2.5}
              aria-hidden="true"
            />
          </span>
          <span className="justify-self-end rounded-full bg-[#0a5bd8] px-3 py-1 text-[0.6875rem] font-semibold text-white">
            Next
          </span>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  Simple: lesson page, strategy guide, study guides                         */
/* ========================================================================== */

function LessonPage() {
  return (
    <article className="lp-page">
      <p className="text-[0.75rem] font-semibold text-[#1f9d55]">
        Lesson · Sentence boundaries
      </p>
      <h3 className="mt-1.5 text-[1.375rem] font-semibold leading-[1.15] tracking-[-0.025em] text-[#121212]">
        When to use a semicolon
      </h3>
      <p className="mt-2.5 text-[0.8125rem] leading-[1.55] text-[#57534e]">
        A semicolon joins two ideas that could each stand alone as a sentence.
      </p>
      <div className="mt-3.5 rounded-[0.75rem] bg-[#eefaf2] px-3 py-2.5">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-[#1f8f4c]">
          The rule
        </p>
        <p className="mt-0.5 text-[0.875rem] font-medium leading-[1.45] text-[#14532d]">
          Complete sentence<span className="px-1 font-bold">;</span>complete
          sentence.
        </p>
      </div>
      <ul className="mt-3.5 flex flex-col gap-2 text-[0.8125rem] leading-[1.45]">
        <li className="flex gap-2">
          <span className="mt-[0.15rem] grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#30b158] text-white">
            <Check
              className="h-2.5 w-2.5"
              strokeWidth={3.5}
              aria-hidden="true"
            />
          </span>
          <span className="text-[#121212]">
            The bus was late; we walked to school.
          </span>
        </li>
        <li className="flex gap-2">
          <span
            aria-hidden="true"
            className="mt-[0.15rem] grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#ff3b30] text-[0.625rem] font-bold leading-none text-white"
          >
            ×
          </span>
          <span className="text-[#8a8580] line-through decoration-[#ff3b30]/50">
            The bus was late; because of the snow.
          </span>
        </li>
      </ul>
      <div
        className="mt-5 flex items-center gap-1"
        role="img"
        aria-label="Step 3 of 5"
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.span
            key={i}
            className="h-1 flex-1 origin-left rounded-full"
            style={{ background: i < 3 ? "#30b158" : "#efece8" }}
            initial={{ scaleX: i < 3 ? 0 : 1 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: 0.4,
              ease: easeOut,
              delay: 0.15 + i * 0.08,
            }}
          />
        ))}
        <span className="ml-2 text-[0.6875rem] tabular-nums text-[#a8a5a2]">
          3 of 5
        </span>
      </div>
    </article>
  );
}

const STEPS = [
  [
    "Read the question first",
    "Know what you are looking for before you read the passage.",
  ],
  [
    "Predict, then look",
    "Say the answer in your own words before you check the choices.",
  ],
  [
    "Eliminate overreach",
    "Cross out choices that claim more than the text supports.",
  ],
];

function StrategyGuide() {
  return (
    <article className="lp-page">
      <p className="text-[0.75rem] font-semibold text-[#1f9d55]">
        Strategy guide · Reading and Writing
      </p>
      <h3 className="mt-1.5 text-[1.375rem] font-semibold leading-[1.15] tracking-[-0.025em] text-[#121212]">
        Main idea questions in three moves
      </h3>
      <ol className="mt-4 flex flex-col gap-3">
        {STEPS.map(([title, body], i) => (
          <motion.li
            key={title}
            className="flex gap-3"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.4,
              ease: easeOut,
              delay: 0.12 + i * 0.07,
            }}
          >
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#eefaf2] text-[0.75rem] font-semibold tabular-nums text-[#1f8f4c]">
              {i + 1}
            </span>
            <div>
              <p className="text-[0.875rem] font-semibold tracking-[-0.01em] text-[#121212]">
                {title}
              </p>
              <p className="text-[0.75rem] leading-[1.45] text-[#57534e]">
                {body}
              </p>
            </div>
          </motion.li>
        ))}
      </ol>
    </article>
  );
}

const GUIDES = [
  {
    title: "Craft and Structure Fundamentals",
    tint: "linear-gradient(160deg,#3d8bff,#0a4fd1)",
    rot: -9,
    x: "-84%",
    y: 18,
  },
  {
    title: "Algebra and Functions",
    tint: "linear-gradient(160deg,#3ccf6e,#16934a)",
    rot: 0,
    x: "0%",
    y: 0,
  },
  {
    title: "Standard English Conventions",
    tint: "linear-gradient(160deg,#ffb547,#ec7a00)",
    rot: 9,
    x: "84%",
    y: 18,
  },
];

function StudyGuides() {
  return (
    <div className="lp-books relative h-[19rem] w-full">
      {GUIDES.map((g, i) => (
        <motion.div
          key={g.title}
          className="lp-book absolute left-1/2 top-1/2"
          style={{
            background: g.tint,
            zIndex: i === 1 ? 2 : 1,
            // The right cover's inner edge sits under the front one, so its
            // text hugs the visible outer edge.
            alignItems: i === 2 ? "flex-end" : undefined,
            textAlign: i === 2 ? "right" : undefined,
            marginLeft: "-4.75rem",
            marginTop: "-7.5rem",
          }}
          initial={{ x: "0%", rotate: 0, y: 30, opacity: 0 }}
          animate={{ x: g.x, rotate: g.rot, y: g.y, opacity: 1 }}
          transition={{
            type: "spring",
            bounce: 0.15,
            duration: 0.7,
            delay: 0.05 + i * 0.06,
          }}
        >
          <span className="text-[0.625rem] font-semibold uppercase tracking-[0.08em] text-white/75">
            Study guide
          </span>
          <span className="mt-1 text-[1rem] font-semibold leading-[1.15] tracking-[-0.02em] text-white">
            {g.title}
          </span>
          <span className="mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[0.625rem] font-semibold text-white">
            <Download
              className="h-2.5 w-2.5"
              strokeWidth={2.6}
              aria-hidden="true"
            />
            PDF
          </span>
        </motion.div>
      ))}
    </div>
  );
}

export function LessonsVisual({ index }: { index: number }) {
  return (
    <Swap id={index}>
      {index === 0 ? (
        <LessonPage />
      ) : index === 1 ? (
        <StrategyGuide />
      ) : (
        <StudyGuides />
      )}
    </Swap>
  );
}

/* ========================================================================== */
/*  Understandable: accuracy, weak spots, pacing                              */
/* ========================================================================== */

function Grow({
  pct,
  color,
  delay,
}: {
  pct: number;
  color: string;
  delay: number;
}) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-[#efece8]">
      <motion.div
        className="h-full origin-left rounded-full"
        style={{ background: color }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: pct / 100 }}
        transition={{ duration: 0.8, ease: easeOut, delay }}
      />
    </div>
  );
}

const ACCURACY: [string, number, number][] = [
  ["Information and Ideas", 72, 4],
  ["Craft and Structure", 58, -3],
  ["Expression of Ideas", 81, 6],
  ["Standard English Conventions", 69, 2],
];

function AccuracyCard() {
  return (
    <div className="lp-page lp-page--wide">
      <p className="text-[0.75rem] font-semibold uppercase tracking-[0.06em] text-[#8a8580]">
        Accuracy by domain
      </p>
      <p className="mt-0.5 text-[1.0625rem] font-semibold tracking-[-0.015em] text-[#121212]">
        Reading and Writing
      </p>
      <ul className="mt-4 flex flex-col gap-3.5">
        {ACCURACY.map(([name, pct, delta], i) => (
          <li key={name}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[0.8125rem]">
              <span className="truncate text-[#343433]">{name}</span>
              <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                <span
                  className="text-[0.6875rem] font-medium"
                  style={{ color: delta >= 0 ? "#1f9d55" : "#e0480c" }}
                >
                  {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}
                </span>
                <span className="font-semibold text-[#121212]">{pct}%</span>
              </span>
            </div>
            <Grow pct={pct} color="#ff5310" delay={0.1 + i * 0.06} />
          </li>
        ))}
      </ul>
    </div>
  );
}

const WEAK: [string, string, number, string][] = [
  ["Boundaries", "Standard English Conventions", 48, "#ff3b30"],
  ["Inferences", "Information and Ideas", 55, "#ff6b1a"],
  ["Circles", "Geometry and Trigonometry", 58, "#ff9f0a"],
];

function WeakSpotsCard() {
  return (
    <div className="lp-page lp-page--wide">
      <p className="text-[0.75rem] font-semibold uppercase tracking-[0.06em] text-[#8a8580]">
        Needs review
      </p>
      <p className="mt-0.5 text-[1.0625rem] font-semibold tracking-[-0.015em] text-[#121212]">
        Your lowest-scoring topics
      </p>
      <ul className="mt-3 flex flex-col">
        {WEAK.map(([topic, domain, pct, color], i) => (
          <motion.li
            key={topic}
            className="flex items-center gap-3 border-b border-black/[0.06] py-2.5 last:border-0"
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: 0.35,
              ease: easeOut,
              delay: 0.1 + i * 0.07,
            }}
          >
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
              style={{ background: `${color}1a` }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: color }}
              />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.875rem] font-semibold tracking-[-0.01em] text-[#121212]">
                {topic}
              </p>
              <p className="truncate text-[0.6875rem] text-[#8a8580]">
                {domain}
              </p>
            </div>
            <span
              className="text-[1rem] font-semibold tabular-nums tracking-[-0.02em]"
              style={{ color }}
            >
              {pct}%
            </span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

const TIMES = [
  58, 72, 64, 49, 81, 66, 55, 70, 62, 93, 60, 57, 68, 74, 51, 63, 59, 88, 61,
  65, 54, 69, 71, 58, 62, 77, 60,
];
const TARGET = 71;
const TOP = 100;

function PacingCard() {
  const avg = Math.round(TIMES.reduce((a, b) => a + b, 0) / TIMES.length);
  const over = TIMES.filter((t) => t > TARGET).length;
  return (
    <div className="lp-page lp-page--wide">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[0.75rem] font-semibold uppercase tracking-[0.06em] text-[#8a8580]">
            Average pace
          </p>
          <p className="mt-1 flex items-baseline gap-1 text-[2.25rem] font-semibold leading-none tracking-[-0.035em] tabular-nums text-[#121212]">
            {avg}
            <span className="text-[0.9375rem] tracking-[-0.01em] text-[#8a8580]">
              s per question
            </span>
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-[#eaf8ee] px-2.5 py-1 text-[0.75rem] font-semibold text-[#16773a]">
          On pace
        </span>
      </div>
      <div className="relative mt-6 h-28">
        <div
          className="absolute inset-x-0 z-10 border-t border-dashed border-[#ff5310]/70"
          style={{ bottom: `${(TARGET / TOP) * 100}%` }}
          aria-hidden="true"
        >
          <span className="absolute -top-4 right-0 text-[0.625rem] font-medium text-[#e0480c]">
            {TARGET}s target
          </span>
        </div>
        <div
          className="absolute inset-0 flex items-end gap-[3px]"
          aria-hidden="true"
        >
          {TIMES.map((t, i) => (
            <motion.span
              key={i}
              className="flex-1 origin-bottom rounded-t-[2px]"
              style={{
                height: `${(t / TOP) * 100}%`,
                background: t > TARGET ? "#ff5310" : "#d9d5cf",
              }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{
                duration: 0.6,
                ease: easeOut,
                delay: 0.05 + i * 0.015,
              }}
            />
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex justify-between text-[0.625rem] tabular-nums text-[#a8a5a2]">
        <span>Q1</span>
        <span>Q27</span>
      </div>
      <p className="mt-3 text-[0.75rem] text-[#57534e]">
        <span className="font-semibold text-[#e0480c]">{over} questions</span>{" "}
        ran over the target time.
      </p>
    </div>
  );
}

export function PerformanceVisual({ index }: { index: number }) {
  return (
    <Swap id={index}>
      {index === 0 ? (
        <AccuracyCard />
      ) : index === 1 ? (
        <WeakSpotsCard />
      ) : (
        <PacingCard />
      )}
    </Swap>
  );
}
