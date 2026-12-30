"use client";

import { displayDomain, LESSONS, SKILL_MAP } from "@/lib/lessons";
import { Bookmark, Check, ChevronDown, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { Details } from "./Showcases";

/** Every panel shares one grid cell and keeps its space, so the section is as
 *  tall as its tallest panel and switching never moves the page. */
function Panels({ index, children }: { index: number; children: ReactNode[] }) {
  return (
    <div className="sc-stack">
      {children.map((panel, i) => (
        <div key={i} className="sc-panel" data-active={i === index || undefined} inert={i !== index}>
          {panel}
        </div>
      ))}
    </div>
  );
}

/* ========================================================================== */
/*  Practice: a working question, drawn like /question-rush                   */
/* ========================================================================== */

type Item = {
  section: string;
  n: number;
  prompt: string;
  choices: string[];
  answer: number;
  out: number[];
  why: string;
};

// Original sample questions, written for this page.
const READING: Item = {
  section: "Reading and Writing",
  n: 7,
  prompt: "Which choice best states the main idea of the text?",
  choices: [
    "City bees fly farther to forage.",
    "Steady blooms help city hives thrive.",
    "Rural hives are in decline.",
    "Gardens attract fewer pests.",
  ],
  answer: 1,
  out: [0, 2],
  why: "The text links the hives' output to gardens blooming one after another, so the steady supply of flowers is the main idea.",
};
const MATH: Item = {
  section: "Math",
  n: 12,
  prompt: "f(x) = x² − 6x + 5. What is the minimum value of f?",
  choices: ["−5", "−4", "3", "5"],
  answer: 1,
  out: [2, 3],
  why: "The lowest point of the graph is at x = 3, and f(3) = 9 − 18 + 5 = −4.",
};

function Passage({ marked }: { marked: boolean }) {
  return (
    <p className="sc-passage">
      Rooftop hives in Ulaanbaatar often outproduce rural ones. Researchers suggest the reason is
      timing: city gardens{" "}
      <span className="sc-mark" data-on={marked || undefined}>
        bloom one after another all summer
      </span>
      , so bees never run short of nectar.
    </p>
  );
}

// y = x² − 6x + 5 on x −1…7, y −6…8, in a 320 × 280 box (40 and 20 px a unit).
const px = (x: number) => (x + 1) * 40;
const py = (y: number) => (8 - y) * 20;
const CURVE = Array.from({ length: 67 }, (_, i) => -0.3 + i * 0.1)
  .map((x, i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(x * x - 6 * x + 5).toFixed(1)}`)
  .join("");

function Graph({ shown }: { shown: boolean }) {
  return (
    <div className="sc-graph">
      <p className="sc-graph__expr">
        <span aria-hidden="true" />
        y = x² − 6x + 5
      </p>
      <svg viewBox="0 0 320 280" role="img" aria-label="Graph of y = x² − 6x + 5, lowest at (3, −4)">
        {Array.from({ length: 7 }, (_, i) => (
          <line key={`v${i}`} x1={px(i)} x2={px(i)} y1="0" y2="280" stroke="#ececef" />
        ))}
        {[-4, -2, 2, 4, 6].map((y) => (
          <line key={`h${y}`} x1="0" x2="320" y1={py(y)} y2={py(y)} stroke="#ececef" />
        ))}
        <line x1={px(0)} x2={px(0)} y1="0" y2="280" stroke="#86868b" strokeWidth="1.25" />
        <line x1="0" x2="320" y1={py(0)} y2={py(0)} stroke="#86868b" strokeWidth="1.25" />
        <path className="sc-curve" data-on={shown || undefined} d={CURVE} pathLength={1} />
        <g className="sc-point" data-on={shown || undefined}>
          <circle cx={px(3)} cy={py(-4)} r="5" fill="#c74440" />
          <text x={px(3)} y={py(-4) + 24} textAnchor="middle" fontSize="14" fontWeight="600" fill="#121212">
            (3, −4)
          </text>
        </g>
      </svg>
    </div>
  );
}

function Question({ item, step, active, left }: {
  item: Item;
  step: number;
  active: boolean;
  left: (on: boolean) => ReactNode;
}) {
  const [marked, setMarked] = useState(false);
  const [crossing, setCrossing] = useState(false);
  const [out, setOut] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [why, setWhy] = useState(false);

  // Each detail sets the question to the moment it describes; from there the
  // visitor can carry on by hand.
  useEffect(() => {
    setMarked(false);
    setCrossing(step >= 1);
    setOut(step >= 1 ? item.out : []);
    setPicked(step >= 2 ? item.answer : null);
    setChecked(step >= 2);
    setWhy(step >= 3);
  }, [step, item]);

  const right = checked && picked === item.answer;
  return (
    <div
      className="sc-q"
      data-active={active || undefined}
      data-math={item === MATH || undefined}
      inert={!active}
    >
      <div className="sc-q__left">{left(active)}</div>
      <div className="sc-q__right">
        <div className="sc-tools">
          <span className="sc-tools__n">{item.n}</span>
          <button
            type="button"
            className="sc-tools__mark"
            aria-pressed={marked}
            onClick={() => setMarked(!marked)}
          >
            <Bookmark size={14} strokeWidth={2.4} fill={marked ? "currentColor" : "none"} aria-hidden="true" />
            Mark for Review
          </button>
          <button
            type="button"
            className="sc-tools__cross"
            aria-label="Cross out answers"
            aria-pressed={crossing}
            onClick={() => setCrossing(!crossing)}
          >
            S
          </button>
        </div>
        <p className="sc-prompt">{item.prompt}</p>
        <ul className="sc-choices">
          {item.choices.map((c, i) => {
            const gone = out.includes(i);
            const isPicked = picked === i;
            const state = isPicked ? (checked ? (right ? "right" : "wrong") : "picked") : gone ? "out" : "idle";
            return (
              <li key={c} className="sc-choice" data-state={state}>
                <button
                  type="button"
                  className="sc-choice__main"
                  aria-pressed={isPicked}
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
                      <Check size={13} strokeWidth={3.2} />
                    ) : state === "wrong" ? (
                      <X size={13} strokeWidth={3.2} />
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
                  // Always takes its space, so switching it on never wraps an answer.
                  <button
                    type="button"
                    className="sc-choice__cross"
                    data-on={(crossing && !checked) || undefined}
                    aria-label={`${gone ? "Restore" : "Cross out"} choice ${"ABCD"[i]}`}
                    aria-pressed={gone}
                    onClick={() => setOut(gone ? out.filter((x) => x !== i) : [...out, i])}
                  >
                    {"ABCD"[i]}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {/* Always takes its space, so opening it never moves the page. */}
        <div className="sc-why" data-on={why || undefined} aria-hidden={!why}>
          <p className="sc-why__title">Explanation</p>
          <p>{item.why}</p>
        </div>
      </div>
      <div className="sc-q__foot">
        <span className="sc-pill sc-pill--dark">
          {item.n} of 27
          <ChevronDown size={13} strokeWidth={2.6} aria-hidden="true" />
        </span>
        <span className="flex items-center gap-2">
          <span role="status" className="sc-result" data-tone={right ? "right" : "wrong"}>
            {checked ? (right ? "Correct" : "Not quite") : ""}
          </span>
          <button
            type="button"
            className="sc-pill"
            aria-pressed={why}
            onClick={() => setWhy(!why)}
          >
            Explanation
          </button>
        </span>
      </div>
    </div>
  );
}

function Clock({ running }: { running: boolean }) {
  const [s, setS] = useState(31 * 60 + 42);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setS((v) => (v > 0 ? v - 1 : 32 * 60)), 1000);
    return () => window.clearInterval(t);
  }, [running]);
  return (
    <span className="sc-clock">
      <span className="tabular-nums">
        {hidden ? "––:––" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`}
      </span>
      <button type="button" aria-label={hidden ? "Show the time" : "Hide the time"} onClick={() => setHidden(!hidden)}>
        {hidden ? "Show" : "Hide"}
      </button>
    </span>
  );
}

export function PracticeStage({
  details,
  math,
  onMath,
}: {
  details: Details;
  math: boolean;
  onMath: (math: boolean) => void;
}) {
  const step = details.active;
  return (
    <div className="sc-window" role="group" aria-label="Practice question you can try">
      <div className="sc-window__bar">
        <div className="sc-switch" role="group" aria-label="Section">
          {[READING, MATH].map((q, i) => (
            <button key={q.section} type="button" aria-pressed={math === !!i} onClick={() => onMath(!!i)}>
              {i ? (
                "Math"
              ) : (
                <>
                  <span className="max-sm:hidden">Reading and Writing</span>
                  <span className="sm:hidden">Reading</span>
                </>
              )}
            </button>
          ))}
        </div>
        <Clock running={details.playing} />
      </div>
      <div className="sc-stack">
        <Question item={READING} step={step} active={!math} left={(on) => <Passage marked={on} />} />
        <Question item={MATH} step={step} active={math} left={(on) => <Graph shown={on} />} />
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  Lessons: the real first lesson, the real skill map, the real folders      */
/* ========================================================================== */

const LESSON = LESSONS[0]!;

const JOINS = [
  { mark: ",", name: "Comma", ok: false, note: "A comma alone can't hold two complete sentences together." },
  { mark: ";", name: "Semicolon", ok: true, note: "Both sides can stand alone, so a semicolon can join them." },
];

function LessonCard() {
  const [pick, setPick] = useState(1);
  const join = JOINS[pick]!;
  return (
    <div className="sc-card sc-lesson">
      <div className="sc-lesson__path">
        <p className="sc-small">{LESSON.title}</p>
        <ol>
          {LESSON.parts.map((p, i) => (
            <li key={p.id} aria-current={i === 2 ? "step" : undefined} data-done={i < 2 || undefined}>
              <span aria-hidden="true">{i < 2 ? <Check size={12} strokeWidth={3.2} /> : i + 1}</span>
              {p.label}
            </li>
          ))}
        </ol>
      </div>
      <div className="sc-lesson__body">
        <p className="sc-small">Pick what goes between them</p>
        <p className="sc-sentence">
          The bus was late
          <span className="sc-sentence__mark" data-ok={join.ok || undefined}>
            {join.mark}
          </span>{" "}
          we walked to school.
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Punctuation">
          {JOINS.map((j, i) => (
            <button key={j.name} type="button" className="sc-pick" aria-pressed={i === pick} onClick={() => setPick(i)}>
              <span aria-hidden="true">{j.mark}</span>
              {j.name}
            </button>
          ))}
        </div>
        <p className="sc-note" data-ok={join.ok || undefined} role="status">
          {join.ok ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : <X size={16} strokeWidth={3} aria-hidden="true" />}
          {join.note}
        </p>
      </div>
    </div>
  );
}

function SkillMap() {
  return (
    <div className="sc-card sc-map">
      {[...SKILL_MAP.rw, ...SKILL_MAP.math].map(({ domain, skills }) => (
        <div key={domain}>
          <p className="sc-map__domain">{displayDomain(domain)}</p>
          <ul>
            {skills.slice(0, 2).map((s) => (
              <li key={s}>{s}</li>
            ))}
            <li className="sc-map__more">{skills.length} skills</li>
          </ul>
        </div>
      ))}
    </div>
  );
}

const FOLDERS = [
  { title: "Math", sub: "Digital SAT", tint: "#3d8bff" },
  { title: "Reading and Writing", sub: "Digital SAT", tint: "#8b6cf0" },
  { title: "Application process", sub: "College applications", tint: "#2fae66" },
];

function Folders() {
  return (
    <div className="sc-folders">
      {FOLDERS.map((f) => (
        <div key={f.title} className="sc-folder" style={{ "--tint": f.tint } as React.CSSProperties}>
          <span className="sc-folder__art" aria-hidden="true">
            <i />
            <i />
            <b />
          </span>
          <p>{f.title}</p>
          <p className="sc-small">{f.sub}</p>
        </div>
      ))}
    </div>
  );
}

export function LessonsStage({ index }: { index: number }) {
  return (
    <Panels index={index}>
      <LessonCard />
      <SkillMap />
      <Folders />
    </Panels>
  );
}

/* ========================================================================== */
/*  Analytics: example numbers in the shape of the real page                  */
/* ========================================================================== */

type Row = { name: string; total: number; accuracy: number; avg: number; right: number };

const DOMAINS: Row[] = [
  { name: "Information and Ideas", total: 64, accuracy: 72, avg: 74, right: 68 },
  { name: "Craft and Structure", total: 58, accuracy: 59, avg: 81, right: 70 },
  { name: "Expression of Ideas", total: 41, accuracy: 81, avg: 57, right: 55 },
  { name: "Standard English Conventions", total: 52, accuracy: 69, avg: 49, right: 46 },
  { name: "Algebra", total: 73, accuracy: 84, avg: 68, right: 62 },
  { name: "Advanced Math", total: 47, accuracy: 63, avg: 104, right: 91 },
  { name: "Problem-Solving and Data Analysis", total: 39, accuracy: 76, avg: 88, right: 82 },
  { name: "Geometry and Trigonometry", total: 28, accuracy: 60, avg: 97, right: 85 },
];

// The three skills of Craft and Structure: 24 + 19 + 15 = 58 questions,
// 18 + 9 + 7 = 34 right, which is the domain's 59%.
const SKILLS: Row[] = [
  { name: "Words in Context", total: 24, accuracy: 75, avg: 58, right: 54 },
  { name: "Text Structure and Purpose", total: 19, accuracy: 47, avg: 92, right: 81 },
  { name: "Cross-Text Connections", total: 15, accuracy: 47, avg: 104, right: 95 },
];

function Bar({ pct, low, i }: { pct: number; low?: boolean; i: number }) {
  return (
    <span className="sc-bar" aria-hidden="true">
      <span data-low={low || undefined} style={{ width: `${pct}%`, transitionDelay: `${i * 40}ms` }} />
    </span>
  );
}

function Report({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="sc-card sc-report">
      <div className="sc-report__head">
        <p>{title}</p>
        <p className="sc-small">Example numbers</p>
      </div>
      {children}
    </div>
  );
}

function DomainReport() {
  return (
    <Report title="Accuracy by domain">
      <ul className="sc-report__grid">
        {DOMAINS.map((d, i) => (
          <li key={d.name}>
            <span className="sc-report__row">
              <span>{d.name}</span>
              <strong>{d.accuracy}%</strong>
            </span>
            <Bar pct={d.accuracy} low={d.accuracy < 65} i={i} />
          </li>
        ))}
      </ul>
    </Report>
  );
}

function SkillReport() {
  return (
    <Report title="Craft and Structure">
      <table className="sc-table">
        <thead>
          <tr>
            <th scope="col">Skill</th>
            <th scope="col">Questions</th>
            <th scope="col">Accuracy</th>
            <th scope="col" className="max-sm:hidden">
              Avg time
            </th>
          </tr>
        </thead>
        <tbody>
          {SKILLS.map((s) => (
            <tr key={s.name}>
              <th scope="row">{s.name}</th>
              <td>{s.total}</td>
              <td data-low={s.accuracy < 65 || undefined}>{s.accuracy}%</td>
              <td className="max-sm:hidden">{s.avg}s</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Report>
  );
}

function TimeReport() {
  return (
    <Report title="Average time per question">
      <ul className="sc-report__grid">
        {DOMAINS.map((d, i) => (
          <li key={d.name}>
            <span className="sc-report__row">
              <span>{d.name}</span>
              <strong>{d.avg}s</strong>
            </span>
            <Bar pct={(d.avg / 120) * 100} i={i} />
            <span className="sc-small">{d.right}s when right</span>
          </li>
        ))}
      </ul>
    </Report>
  );
}

export function PerformanceStage({ index }: { index: number }) {
  return (
    <Panels index={index}>
      <DomainReport />
      <SkillReport />
      <TimeReport />
    </Panels>
  );
}
