"use client";

import { AnswerAction } from "@/components/dsat/question-rush/AnswerAction";
import { displayDomain, LESSONS, SKILL_MAP } from "@/lib/lessons";
import { Bookmark, Calculator, Check, ChevronDown, ChevronLeft, Clock, X } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { Jump } from "./Showcases";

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

/** Text that only needs to look like text. */
function Lines({ widths }: { widths: number[] }) {
  return (
    <span className="sc-lines" aria-hidden="true">
      {widths.map((w) => (
        <i key={w} style={{ width: `${w}%` }} />
      ))}
    </span>
  );
}

/** Back to the skill list. */
function Back({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="sc-back" data-tap="skills" onClick={onClick}>
      <ChevronLeft size={18} strokeWidth={2.3} aria-hidden="true" />
      {children}
    </button>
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
    "Bees fly farther.",
    "Blooms feed bees.",
    "Hives are shrinking.",
    "Gardens stop pests.",
  ],
  answer: 1,
  out: [0, 2],
  why: "The blooms take turns, so the bees never run out of nectar.",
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

type State = {
  saved: boolean;
  crossing: boolean;
  out: number[];
  picked: number | null;
  checked: boolean;
  why: boolean;
};
const FRESH: State = { saved: false, crossing: false, out: [], picked: null, checked: false, why: false };

/** The question as it stands right after a feature has been shown. */
function stateAfter(feature: number): State {
  if (feature === CROSS) return { ...FRESH, crossing: true, out: READING.out };
  if (feature === CHECK || feature === WHY)
    return { ...FRESH, crossing: true, out: READING.out, picked: READING.answer, checked: true, why: feature === WHY };
  return FRESH;
}

function Question({
  item,
  n,
  state,
  set,
  onNext,
  active,
  grid,
  live,
  children,
}: {
  item: Item;
  n: number;
  state: State;
  set: (change: Partial<State>) => void;
  onNext: () => void;
  active: boolean;
  /** Short answers sit two by two. */
  grid?: boolean;
  /** Announce results. Off while the demo plays by itself. */
  live: boolean;
  children: ReactNode;
}) {
  const { saved, crossing, out, picked, checked, why } = state;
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
          onClick={() => set({ saved: !saved })}
        >
          <Bookmark size={16} strokeWidth={2.4} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
        </button>
        <span role={live ? "status" : undefined} className="sc-result" data-right={right || undefined}>
          {checked ? (right ? "Correct" : "Not quite") : ""}
        </span>
        {checked ? (
          <button
            type="button"
            className="sc-tools__why"
            data-tap="explain"
            aria-expanded={why}
            onClick={() => set({ why: !why })}
          >
            {why ? "Hide" : "Explain"}
          </button>
        ) : (
          <button
            type="button"
            className="sc-cross"
            data-tool
            data-tap="cross"
            aria-label="Cross out answers"
            aria-pressed={crossing}
            onClick={() => set({ crossing: !crossing })}
          >
            S
          </button>
        )}
      </div>
      <p className="sc-prompt">{item.prompt}</p>
      <ul className="sc-choices">
        {item.choices.map((c, i) => {
          const letter = "ABCD"[i]!;
          const gone = out.includes(i);
          const mine = picked === i;
          const status = mine ? (checked ? (right ? "right" : "wrong") : "picked") : gone ? "out" : "idle";
          return (
            <li key={c}>
              {/* Reading the explanation folds away every answer but yours. */}
              <Unfold open={!why || mine}>
                <div className="sc-choice" data-state={status}>
                  <button
                    type="button"
                    className="sc-choice__main"
                    data-tap={`choice-${letter}`}
                    aria-pressed={mine}
                    disabled={right}
                    onClick={() => set({ picked: i, checked: false, why: false, out: out.filter((x) => x !== i) })}
                  >
                    <span className="sc-choice__letter" aria-hidden="true">
                      {status === "right" ? (
                        <Check size={14} strokeWidth={3.2} />
                      ) : status === "wrong" ? (
                        <X size={14} strokeWidth={3.2} />
                      ) : (
                        letter
                      )}
                    </span>
                    <span className="sc-choice__text">{c}</span>
                  </button>
                  {status === "picked" || status === "right" ? (
                    // The same button as in practice: Check becomes Next.
                    <span className="sc-choice__action" data-tap={right ? "next" : "check"}>
                      <AnswerAction
                        label={right ? "Next" : "Check"}
                        labels={["Check", "Next"]}
                        tone={right ? "right" : "check"}
                        onAction={() => (right ? onNext() : set({ checked: true }))}
                      />
                    </span>
                  ) : (
                    crossing &&
                    !checked && (
                      <button
                        type="button"
                        className="sc-cross"
                        data-tap={`cross-${letter}`}
                        aria-label={`${gone ? "Restore" : "Cross out"} choice ${letter}`}
                        aria-pressed={gone}
                        onClick={() => set({ out: gone ? out.filter((x) => x !== i) : [...out, i] })}
                      >
                        {letter}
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

export function PracticeScreen({ jump, playing }: { jump: Jump; playing: boolean }) {
  const [seconds, setSeconds] = useState(31 * 60 + 42);
  const [hidden, setHidden] = useState(false);
  const [math, setMath] = useState(false);
  const [graph, setGraph] = useState(false);
  const [mark, setMark] = useState(true);
  const [reading, setReading] = useState(FRESH);
  const [algebra, setAlgebra] = useState(FRESH);

  useEffect(() => {
    const { to } = jump;
    setHidden(to === TIMER);
    setMath(to >= DESMOS);
    setGraph(to >= DESMOS);
    setMark(to >= MARK);
    setReading(stateAfter(to));
    setAlgebra(FRESH);
  }, [jump]);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => setSeconds((v) => (v > 0 ? v - 1 : 32 * 60)), 1000);
    return () => window.clearInterval(t);
  }, [playing]);

  // Going between the two questions leaves a clean one behind.
  const openMath = () => {
    setGraph(false);
    setAlgebra(FRESH);
    setMath(true);
  };
  const openReading = () => {
    setMark(false);
    setReading(FRESH);
    setMath(false);
  };

  return (
    <>
      <div className="sc-bar">
        <button
          type="button"
          className="sc-icon"
          data-tap="back"
          aria-label={math ? "Previous question" : "Start this question again"}
          onClick={openReading}
        >
          <ChevronLeft size={20} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <p>{math ? "Math" : "Reading and Writing"}</p>
        {math && (
          <button
            type="button"
            className="sc-icon sc-bar__calc"
            data-tap="calculator"
            aria-label="Calculator"
            aria-pressed={graph}
            onClick={() => setGraph(!graph)}
          >
            <Calculator size={18} strokeWidth={2.1} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="sc-clock"
          data-tap="clock"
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
        <Question
          item={READING}
          n={7}
          state={reading}
          set={(change) => setReading((s) => ({ ...s, ...change }))}
          onNext={openMath}
          active={!math}
          live={!playing}
        >
          <p className="sc-passage">
            City gardens{" "}
            <span className="sc-mark" data-tap="mark" data-on={mark || undefined} onClick={() => setMark(!mark)}>
              bloom in turn all summer
            </span>
            , so bees always have nectar.
          </p>
          <Lines widths={[100, 62]} />
        </Question>
        <Question
          item={MATH}
          n={8}
          state={algebra}
          set={(change) => setAlgebra((s) => ({ ...s, ...change }))}
          onNext={openReading}
          active={math}
          live={!playing}
          grid
        >
          <Graph shown={graph} />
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

function LessonPanel({
  pick,
  setPick,
  onSkills,
  live,
}: {
  pick: number;
  setPick: (i: number) => void;
  onSkills: () => void;
  live: boolean;
}) {
  const join = JOINS[pick]!;
  return (
    <>
      <Back onClick={onSkills}>Skills</Back>
      <div className="sc-steps" role="img" aria-label={`Part ${PART + 1} of ${LESSON.parts.length}`}>
        {LESSON.parts.map((p, i) => (
          <i key={p.id} data-on={i <= PART || undefined} />
        ))}
      </div>
      <h3 className="sc-h">{LESSON.parts[PART]!.label}</h3>
      <p className="sc-sentence">
        The bus was late
        <span data-ok={join.ok || undefined}>{join.mark}</span> we walked to school.
      </p>
      <div className="sc-picks" role="group" aria-label="Punctuation">
        {JOINS.map((j, i) => (
          <button
            key={j.name}
            type="button"
            data-tap={j.name.toLowerCase()}
            aria-pressed={i === pick}
            onClick={() => setPick(i)}
          >
            {j.name}
          </button>
        ))}
      </div>
      <p className="sc-note" data-ok={join.ok || undefined} role={live ? "status" : undefined}>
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

// The domain the first lesson belongs to.
const LESSON_DOMAIN = SKILL_MAP.rw.findIndex((d) => d.skills.includes("Boundaries"));

function SkillsPanel({
  open,
  setOpen,
  onLesson,
  onResources,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  onLesson: () => void;
  onResources: () => void;
}) {
  return (
    <>
      <div className="sc-report__head">
        <h3 className="sc-h">Skills</h3>
        <button type="button" className="sc-textlink" data-tap="resources" onClick={onResources}>
          Resources
        </button>
      </div>
      <ul className="sc-list">
        {[...SKILL_MAP.rw, ...SKILL_MAP.math].map(({ domain, skills }, i) => {
          const row = (
            <>
              <span className="sc-dot" data-math={i > 3 || undefined}>
                {skills.length}
              </span>
              <span className="sc-list__name">{displayDomain(domain)}</span>
            </>
          );
          if (i !== LESSON_DOMAIN)
            return (
              <li key={domain}>
                <div className="sc-list__row">{row}</div>
              </li>
            );
          return (
            <li key={domain}>
              <button
                type="button"
                className="sc-list__row"
                data-tap="domain"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
              >
                {row}
                <ChevronDown className="sc-chevron" data-open={open || undefined} size={17} strokeWidth={2.4} aria-hidden="true" />
              </button>
              <Unfold open={open}>
                <ul className="sc-skills">
                  {skills.map((name) => (
                    <li key={name}>
                      <span>{name}</span>
                      {name === "Boundaries" ? (
                        <button type="button" className="sc-textlink" data-tap="lesson" onClick={onLesson}>
                          Lesson
                        </button>
                      ) : (
                        <span className="sc-textlink">Practice</span>
                      )}
                    </li>
                  ))}
                </ul>
              </Unfold>
            </li>
          );
        })}
      </ul>
    </>
  );
}

const FOLDERS = [
  { title: "Math", sub: "Digital SAT", tint: "#3d8bff" },
  { title: "Reading and Writing", sub: "Digital SAT", tint: "#8b6cf0" },
  { title: "Application process", sub: "College applications", tint: "#2fae66" },
];

function FoldersPanel({ onSkills }: { onSkills: () => void }) {
  return (
    <>
      <Back onClick={onSkills}>Skills</Back>
      <h3 className="sc-h">Resources</h3>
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

type View = "lesson" | "skills" | "folders";

export function LessonsScreen({ jump, playing }: { jump: Jump; playing: boolean }) {
  const [view, setView] = useState<View>("lesson");
  const [pick, setPick] = useState(1);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setView(jump.to === 1 ? "skills" : jump.to === 2 ? "folders" : "lesson");
    setPick(jump.to < 0 ? 0 : 1);
    setOpen(jump.to === 1);
  }, [jump]);

  const panels: Record<View, ReactNode> = {
    skills: (
      <SkillsPanel
        open={open}
        setOpen={setOpen}
        onLesson={() => {
          setPick(0);
          setView("lesson");
        }}
        onResources={() => setView("folders")}
      />
    ),
    lesson: (
      <LessonPanel
        pick={pick}
        setPick={setPick}
        live={!playing}
        onSkills={() => {
          setOpen(false);
          setView("skills");
        }}
      />
    ),
    folders: <FoldersPanel onSkills={() => setView("skills")} />,
  };
  return (
    <div className="sc-stack">
      {(Object.keys(panels) as View[]).map((name) => (
        <div
          key={name}
          className="sc-panel"
          // The skill list is home, on the left; what it opens comes from the right.
          data-at={name === view ? "here" : name === "skills" ? "left" : "right"}
          inert={name !== view}
        >
          {panels[name]}
        </div>
      ))}
    </div>
  );
}

/* ========================================================================== */
/*  Analytics: one list in three states, with example numbers                 */
/* ========================================================================== */

const DOMAINS = [
  { name: "Information and Ideas", accuracy: 72, avg: 74 },
  { name: "Craft and Structure", accuracy: 59, avg: 81 },
  { name: "Expression of Ideas", accuracy: 81, avg: 57 },
  { name: "Standard English Conventions", accuracy: 69, avg: 49 },
  { name: "Algebra", accuracy: 84, avg: 68 },
  { name: "Advanced Math", accuracy: 63, avg: 104 },
  { name: "Problem-Solving and Data Analysis", accuracy: 76, avg: 88 },
];

// Craft and Structure: 18 of 24, 9 of 19 and 7 of 15 right, 34 of 58 in all,
// which is the domain's 59%.
const SKILLS = [
  { name: "Words in Context", accuracy: 75 },
  { name: "Text Structure and Purpose", accuracy: 47 },
  { name: "Cross-Text Connections", accuracy: 47 },
];
const OPEN = 1; // Craft and Structure
const LOW = 65;

export function PerformanceScreen({ jump }: { jump: Jump }) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState(false);
  useEffect(() => {
    setOpen(jump.to === 1);
    setTime(jump.to === 2);
  }, [jump]);
  return (
    <div className="sc-report">
      <div className="sc-report__head">
        <h3 className="sc-h">Analytics</h3>
        <small>Example numbers</small>
      </div>
      <div className="sc-switch" role="group" aria-label="Show">
        {[false, true].map((t) => (
          <button
            key={String(t)}
            type="button"
            data-tap={t ? "time" : "accuracy"}
            aria-pressed={time === t}
            onClick={() => {
              setTime(t);
              setOpen(false);
            }}
          >
            {t ? "Time" : "Accuracy"}
          </button>
        ))}
      </div>
      <ul className="sc-list">
        {DOMAINS.map((d, i) => {
          const low = d.accuracy < LOW && !time;
          const row = (
            <>
              <span className="sc-list__name">{d.name}</span>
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
                <button
                  type="button"
                  className="sc-list__row"
                  data-tap="domain"
                  aria-expanded={open}
                  onClick={() => setOpen(!open)}
                >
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
