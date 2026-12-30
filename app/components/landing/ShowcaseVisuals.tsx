"use client";

import { displayDomain, LESSONS, SKILL_MAP } from "@/lib/lessons";
import { Bookmark, Check, ChevronDown, ChevronLeft, Clock, X } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

/* Screens for the phones on the landing page. Three habits, all from Family:
   anything that stays on screen stays put, new things unfold from where they
   belong, and moving between screens has a direction. */

/** Content that unfolds to its real height. */
function Unfold({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className="sc-unfold" data-open={open || undefined} inert={!open}>
      <div>{children}</div>
    </div>
  );
}

/* ========================================================================== */
/*  Practice                                                                  */
/* ========================================================================== */

type Item = {
  prompt: string;
  choices: string[];
  answer: number;
  out: number[];
  why: string;
};

// Original sample questions, written for this page.
const READING: Item = {
  prompt: "What is the main idea of the text?",
  choices: [
    "City bees fly farther.",
    "Steady blooms feed hives.",
    "Rural hives are shrinking.",
    "Gardens keep pests away.",
  ],
  answer: 1,
  out: [0, 2],
  why: "The gardens bloom one after another, so the bees always have nectar. That steady supply is what the whole text is about.",
};
const MATH: Item = {
  prompt: "What is the minimum value of f?",
  choices: ["−5", "−4", "3", "5"],
  answer: 1,
  out: [2, 3],
  why: "The lowest point is at x = 3, and f(3) = 9 − 18 + 5 = −4.",
};

// What each feature button shows, in the order of the buttons.
const MARK = 0;
const CROSS = 1;
const CHECK = 2;
const WHY = 3;
const DESMOS = 4;
const TIMER = 5;

// y = x² − 6x + 5 on x −1…7, y −5…6, at 38 and 15 px a unit.
const px = (x: number) => (x + 1) * 38;
const py = (y: number) => (6 - y) * 15;
const CURVE = Array.from({ length: 63 }, (_, i) => -0.1 + i * 0.1)
  .map((x, i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(x * x - 6 * x + 5).toFixed(1)}`)
  .join("");

function Graph({ shown }: { shown: boolean }) {
  return (
    <div className="sc-graph" data-on={shown || undefined}>
      <p>f(x) = x² − 6x + 5</p>
      <svg viewBox="0 0 304 170" role="img" aria-label="Graph of f, lowest at (3, −4)">
        {[0, 1, 2, 3, 4, 5, 6].map((x) => (
          <line key={x} x1={px(x)} x2={px(x)} y1="0" y2="170" stroke="#ececef" />
        ))}
        {[-4, -2, 2, 4].map((y) => (
          <line key={y} x1="0" x2="304" y1={py(y)} y2={py(y)} stroke="#ececef" />
        ))}
        <path d={`M${px(0)} 0V170M0 ${py(0)}H304`} stroke="#86868b" strokeWidth="1.25" />
        <path className="sc-curve" d={CURVE} pathLength={1} />
        <g className="sc-point">
          <circle cx={px(3)} cy={py(-4)} r="5" fill="#c74440" />
          <text x={px(3)} y={py(-4) - 12} textAnchor="middle" fontSize="13" fontWeight="600" fill="#121212">
            (3, −4)
          </text>
        </g>
      </svg>
    </div>
  );
}

function Question({
  item,
  n,
  feature,
  active,
  grid,
  children,
}: {
  item: Item;
  n: number;
  feature: number;
  active: boolean;
  /** Short answers sit two by two. */
  grid?: boolean;
  children: ReactNode;
}) {
  const [saved, setSaved] = useState(false);
  const [crossing, setCrossing] = useState(false);
  const [out, setOut] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [why, setWhy] = useState(false);

  // Each feature sets the question to the moment it describes; from there the
  // visitor can carry on by hand.
  useEffect(() => {
    const answered = feature === CHECK || feature === WHY;
    setSaved(false);
    setCrossing(feature === CROSS);
    setOut(feature === CROSS ? item.out : []);
    setPicked(answered ? item.answer : null);
    setChecked(answered);
    setWhy(feature === WHY);
  }, [feature, item]);

  const right = checked && picked === item.answer;
  return (
    <div className="sc-q" data-active={active || undefined} data-grid={grid || undefined} inert={!active}>
      {children}
      <div className="sc-tools">
        <span className="sc-tools__n">{n}</span>
        <button
          type="button"
          className="sc-tools__save"
          aria-label="Mark for Review"
          aria-pressed={saved}
          onClick={() => setSaved(!saved)}
        >
          <Bookmark size={16} strokeWidth={2.4} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
        </button>
        <span role="status" className="sc-result" data-right={right || undefined}>
          {checked ? (right ? "Correct" : "Not quite") : ""}
        </span>
        {checked ? (
          <button type="button" className="sc-tools__why" aria-expanded={why} onClick={() => setWhy(!why)}>
            {why ? "Hide" : "Explain"}
          </button>
        ) : (
          <button
            type="button"
            className="sc-cross"
            data-tool
            aria-label="Cross out answers"
            aria-pressed={crossing}
            onClick={() => setCrossing(!crossing)}
          >
            S
          </button>
        )}
      </div>
      <p className="sc-prompt">{item.prompt}</p>
      <ul className="sc-choices">
        {item.choices.map((c, i) => {
          const gone = out.includes(i);
          const mine = picked === i;
          const state = mine ? (checked ? (right ? "right" : "wrong") : "picked") : gone ? "out" : "idle";
          return (
            <li key={c}>
              {/* Reading the explanation folds away every answer but yours. */}
              <Unfold open={!why || mine}>
                <div className="sc-choice" data-state={state}>
                  <button
                    type="button"
                    className="sc-choice__main"
                    aria-pressed={mine}
                    disabled={right}
                    onClick={() => {
                      setPicked(i);
                      setChecked(false);
                      setWhy(false);
                      setOut(out.filter((x) => x !== i));
                    }}
                  >
                    <span className="sc-choice__letter" aria-hidden="true">
                      {state === "right" ? (
                        <Check size={14} strokeWidth={3.2} />
                      ) : state === "wrong" ? (
                        <X size={14} strokeWidth={3.2} />
                      ) : (
                        "ABCD"[i]
                      )}
                    </span>
                    <span className="sc-choice__text">{c}</span>
                  </button>
                  {state === "picked" ? (
                    <button type="button" className="sc-choice__check" onClick={() => setChecked(true)}>
                      Check
                    </button>
                  ) : (
                    crossing &&
                    !checked && (
                      <button
                        type="button"
                        className="sc-cross"
                        aria-label={`${gone ? "Restore" : "Cross out"} choice ${"ABCD"[i]}`}
                        aria-pressed={gone}
                        onClick={() => setOut(gone ? out.filter((x) => x !== i) : [...out, i])}
                      >
                        {"ABCD"[i]}
                      </button>
                    )
                  )}
                </div>
              </Unfold>
            </li>
          );
        })}
      </ul>
      <Unfold open={why}>
        <div className="sc-why">
          <p>Explanation</p>
          {item.why}
        </div>
      </Unfold>
    </div>
  );
}

export function PracticeScreen({ index, playing }: { index: number; playing: boolean }) {
  const [seconds, setSeconds] = useState(31 * 60 + 42);
  const [hidden, setHidden] = useState(false);
  const math = index === DESMOS;

  useEffect(() => setHidden(index === TIMER), [index]);
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => setSeconds((v) => (v > 0 ? v - 1 : 32 * 60)), 1000);
    return () => window.clearInterval(t);
  }, [playing]);

  return (
    <>
      <div className="sc-bar">
        <ChevronLeft size={20} strokeWidth={2.2} aria-hidden="true" />
        <p>{math ? "Math" : "Reading and Writing"}</p>
        <button
          type="button"
          className="sc-clock"
          aria-label={hidden ? "Show the time" : "Hide the time"}
          onClick={() => setHidden(!hidden)}
        >
          <span data-on={!hidden || undefined}>
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </span>
          <span data-on={hidden || undefined}>
            <Clock size={19} strokeWidth={2.2} aria-hidden="true" />
          </span>
        </button>
      </div>
      <div className="sc-stack">
        <Question item={READING} n={7} feature={index} active={!math}>
          <p className="sc-passage">
            City gardens in Ulaanbaatar{" "}
            <span className="sc-mark" data-on={(index >= MARK && index <= WHY) || undefined}>
              bloom one after another all summer
            </span>
            , so rooftop bees never run short of nectar.
          </p>
        </Question>
        <Question item={MATH} n={12} feature={index} active={math} grid>
          <Graph shown={math} />
        </Question>
      </div>
    </>
  );
}

/* ========================================================================== */
/*  Lessons: the real first lesson, the real skill map, the real folders      */
/* ========================================================================== */

const LESSON = LESSONS[0]!;
const PART = 2; // "The semicolon wall"

const JOINS = [
  { mark: ",", name: "Comma", ok: false, note: "A comma alone can't hold two complete sentences together." },
  { mark: ";", name: "Semicolon", ok: true, note: "Both sides can stand alone, so a semicolon can join them." },
];

function LessonPanel() {
  const [pick, setPick] = useState(1);
  const join = JOINS[pick]!;
  return (
    <>
      <div className="sc-steps" role="img" aria-label={`Part ${PART + 1} of ${LESSON.parts.length}`}>
        {LESSON.parts.map((p, i) => (
          <i key={p.id} data-on={i <= PART || undefined} />
        ))}
      </div>
      <p className="sc-kicker">{LESSON.title}</p>
      <h3 className="sc-h">{LESSON.parts[PART]!.label}</h3>
      <p className="sc-sentence">
        The bus was late
        <span data-ok={join.ok || undefined}>{join.mark}</span> we walked to school.
      </p>
      <div className="sc-picks" role="group" aria-label="Punctuation">
        {JOINS.map((j, i) => (
          <button key={j.name} type="button" aria-pressed={i === pick} onClick={() => setPick(i)}>
            {j.name}
          </button>
        ))}
      </div>
      <p className="sc-note" data-ok={join.ok || undefined} role="status">
        {join.ok ? (
          <Check size={17} strokeWidth={3} aria-hidden="true" />
        ) : (
          <X size={17} strokeWidth={3} aria-hidden="true" />
        )}
        {join.note}
      </p>
    </>
  );
}

function SkillsPanel() {
  return (
    <>
      <h3 className="sc-h">Skills</h3>
      <ul className="sc-list">
        {[...SKILL_MAP.rw, ...SKILL_MAP.math].map(({ domain, skills }, i) => (
          <li key={domain}>
            <span className="sc-dot" data-math={i > 3 || undefined}>
              {skills.length}
            </span>
            <span className="sc-list__name">
              {displayDomain(domain)}
              <small>{skills[0]}</small>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

const FOLDERS = [
  { title: "Math", sub: "Digital SAT", tint: "#3d8bff" },
  { title: "Reading and Writing", sub: "Digital SAT", tint: "#8b6cf0" },
  { title: "Application process", sub: "College applications", tint: "#2fae66" },
];

function FoldersPanel() {
  return (
    <>
      <h3 className="sc-h">Downloads</h3>
      <ul className="sc-folders">
        {FOLDERS.map((f) => (
          <li key={f.title} style={{ "--tint": f.tint } as CSSProperties}>
            <span className="sc-folder" aria-hidden="true">
              <i />
              <i />
              <b />
            </span>
            <span className="sc-list__name">
              {f.title}
              <small>{f.sub}</small>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function LessonsScreen({ index }: { index: number }) {
  return (
    <div className="sc-stack">
      {[<LessonPanel key="l" />, <SkillsPanel key="s" />, <FoldersPanel key="f" />].map((panel, i) => (
        <div
          key={i}
          className="sc-panel"
          // Earlier screens wait on the left, later ones on the right.
          data-at={i === index ? "here" : i < index ? "left" : "right"}
          inert={i !== index}
        >
          {panel}
        </div>
      ))}
    </div>
  );
}

/* ========================================================================== */
/*  Analytics: one list in three states, with example numbers                 */
/* ========================================================================== */

const DOMAINS = [
  { name: "Information and Ideas", total: 64, accuracy: 72, avg: 74, right: 68 },
  { name: "Craft and Structure", total: 58, accuracy: 59, avg: 81, right: 70 },
  { name: "Expression of Ideas", total: 41, accuracy: 81, avg: 57, right: 55 },
  { name: "Standard English Conventions", total: 52, accuracy: 69, avg: 49, right: 46 },
  { name: "Algebra", total: 73, accuracy: 84, avg: 68, right: 62 },
  { name: "Advanced Math", total: 47, accuracy: 63, avg: 104, right: 91 },
  { name: "Problem-Solving and Data Analysis", total: 39, accuracy: 76, avg: 88, right: 82 },
];

// The three skills of Craft and Structure: 24 + 19 + 15 = 58 questions,
// 18 + 9 + 7 = 34 right, which is the domain's 59%.
const SKILLS = [
  { name: "Words in Context", total: 24, accuracy: 75 },
  { name: "Text Structure and Purpose", total: 19, accuracy: 47 },
  { name: "Cross-Text Connections", total: 15, accuracy: 47 },
];
const OPEN = 1; // Craft and Structure
const LOW = 65;

export function PerformanceScreen({ index }: { index: number }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(index === 1), [index]);
  const time = index === 2;
  return (
    <div className="sc-report">
      <div className="sc-report__head">
        <h3 className="sc-h">Analytics</h3>
        <small>Example numbers</small>
      </div>
      <ul className="sc-list">
        {DOMAINS.map((d, i) => {
          const low = d.accuracy < LOW && !time;
          const row = (
            <>
              <span className="sc-list__name">
                {d.name}
                <small>{time ? `${d.right}s when right` : `${d.total} questions`}</small>
              </span>
              {i === OPEN && !time && (
                <ChevronDown className="sc-chevron" data-open={open || undefined} size={17} strokeWidth={2.4} aria-hidden="true" />
              )}
              <strong key={time ? "time" : "accuracy"} data-low={low || undefined}>
                {time ? `${d.avg}s` : `${d.accuracy}%`}
              </strong>
            </>
          );
          return (
            <li key={d.name} data-stacked>
              {i === OPEN && !time ? (
                <button type="button" className="sc-list__row" aria-expanded={open} onClick={() => setOpen(!open)}>
                  {row}
                </button>
              ) : (
                <div className="sc-list__row">{row}</div>
              )}
              <span className="sc-meter" aria-hidden="true">
                <i
                  data-low={low || undefined}
                  style={{ transform: `scaleX(${time ? d.avg / 120 : d.accuracy / 100})` }}
                />
              </span>
              {i === OPEN && (
                <Unfold open={open}>
                  <ul className="sc-skills">
                    {SKILLS.map((s) => (
                      <li key={s.name}>
                        <span>{s.name}</span>
                        <strong data-low={s.accuracy < LOW || undefined}>{s.accuracy}%</strong>
                      </li>
                    ))}
                  </ul>
                </Unfold>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
