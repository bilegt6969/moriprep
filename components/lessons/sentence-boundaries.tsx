"use client";

import { LessonPart, LessonShell } from "@/components/lessons/lesson-shell";
import { useLessonProgress } from "@/components/lessons/lesson-progress";
import { getLesson, practiceHref } from "@/lib/lessons";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Copy, Eye, EyeOff, Lock, RotateCcw, Sparkles, Trophy, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cloneElement, isValidElement, useState, type CSSProperties, type ReactNode } from "react";

const LESSON = getLesson("sentence-boundaries")!;
const GREEN = { c: "#2fbf71", t: "#e6f8ee", d: "#17864b" };
const ORANGE = { c: "#ff6a1f", t: "#fff0e6", d: "#c2410c" };

/* -------------------------------------------------------------------------- */
/*  Shared pieces                                                             */
/* -------------------------------------------------------------------------- */

function Widget({ label, children, foot }: { label: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <figure className="my-8 overflow-hidden rounded-[24px] border-2 border-[#e5e5ea] bg-[#fbfbfc]">
      <div className="p-5 sm:p-7">
        <figcaption className="mb-6 text-[12px] font-extrabold uppercase tracking-[0.08em] text-[#a1a1a6]">
          {label}
        </figcaption>
        {children}
      </div>
      <AnimatePresence initial={false} mode="popLayout">
        {/* AnimatePresence needs the key on its direct child. */}
        {isValidElement<{ k: string }>(foot) ? cloneElement(foot, { key: foot.props.k }) : null}
      </AnimatePresence>
    </figure>
  );
}

/** Duolingo-style feedback banner that springs up from the widget's floor. */
function Verdict({ ok, title, body, k }: { ok: boolean; title: string; body: ReactNode; k: string }) {
  const h = ok ? GREEN : ORANGE;
  const reduce = useReducedMotion();
  return (
    <motion.div
      data-verdict={k}
      aria-live="polite"
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ type: "spring", bounce: 0.3, duration: 0.45 }}
      className="flex items-center gap-3.5 px-5 py-4 sm:px-7"
      style={{ background: h.t }}
    >
      <motion.span
        initial={reduce ? false : { scale: 0.4, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", bounce: 0.6, duration: 0.5, delay: 0.05 }}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-white"
        style={{ color: h.c }}
      >
        {ok ? <Check className="size-5" strokeWidth={3.5} /> : <X className="size-5" strokeWidth={3.5} />}
      </motion.span>
      <div className="min-w-0">
        <p className="text-[16px] font-extrabold" style={{ color: h.d }}>
          {title}
        </p>
        <p className="text-[14px] leading-snug" style={{ color: h.d, opacity: 0.85 }}>
          {body}
        </p>
      </div>
    </motion.div>
  );
}

/** Mini checklist of what a widget wants you to do. */
function Steps({ items }: { items: { label: string; done: boolean }[] }) {
  return (
    <ul className="mt-6 flex flex-wrap gap-2">
      {items.map((s) => (
        <li
          key={s.label}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-bold transition-colors ${
            s.done ? "bg-[#e6f8ee] text-[#17864b]" : "bg-[#f0f0f3] text-[#86868b]"
          }`}
        >
          <span
            className={`grid size-4 place-items-center rounded-full ${s.done ? "bg-[#2fbf71] text-white" : "border-2 border-[#c7c7cc]"}`}
          >
            {s.done && <Check className="size-2.5" strokeWidth={4} />}
          </span>
          {s.label}
        </li>
      ))}
    </ul>
  );
}

/** Adds the shake class for one beat, so a wrong tap wiggles. */
function useShake() {
  const [shaking, setShaking] = useState<string | null>(null);
  const shake = (id: string) => {
    setShaking(null);
    requestAnimationFrame(() => setShaking(id));
    window.setTimeout(() => setShaking((s) => (s === id ? null : s)), 420);
  };
  return { shaking, shake };
}

/* -------------------------------------------------------------------------- */
/*  1. Sentence surgery                                                       */
/* -------------------------------------------------------------------------- */

const CHUNKS = [
  { id: "subj", text: "The researchers", label: "Subject", essential: true },
  { id: "verb", text: "published", label: "Verb", essential: true },
  { id: "obj", text: "their findings", label: "Object", essential: false },
  { id: "mod", text: "yesterday", label: "Modifier", essential: false },
];

function SentenceSurgery() {
  const p = useLessonProgress();
  const [removed, setRemoved] = useState<string[]>([]);
  const [labels, setLabels] = useState(false);
  const [broke, setBroke] = useState(false);
  const [reachedCore, setReachedCore] = useState(false);
  const { shaking, shake } = useShake();
  const complete = CHUNKS.filter((c) => c.essential).every((c) => !removed.includes(c.id));
  const core = complete && CHUNKS.filter((c) => !c.essential).every((c) => removed.includes(c.id));
  const done = p.isDone("lesson-01");

  const toggle = (id: string) => {
    const next = removed.includes(id) ? removed.filter((x) => x !== id) : [...removed, id];
    setRemoved(next);
    const stillOk = CHUNKS.filter((c) => c.essential).every((c) => !next.includes(c.id));
    const nowBroke = broke || !stillOk;
    const nowCore = reachedCore || (stillOk && CHUNKS.filter((c) => !c.essential).every((c) => next.includes(c.id)));
    setBroke(nowBroke);
    setReachedCore(nowCore);
    if (!stillOk) {
      // Breaking it is part of the exploration, so it buzzes but doesn't count as a miss.
      shake("row");
      p.sound("wrong");
    } else p.tap();
    if (nowBroke && nowCore) p.complete("lesson-01");
  };

  const verdict = !complete ? (
    <Verdict k="broken" ok={false} title="Oops, it collapsed!" body="Without its subject or its verb, nothing is left to stand on. Tap it to put it back." />
  ) : core ? (
    <Verdict k="core" ok title="You found the core!" body="“The researchers published.” Subject + verb is all a sentence needs." />
  ) : removed.length ? (
    <Verdict k="ok" ok title="Still standing" body="You removed detail, not structure. Keep going." />
  ) : null;

  return (
    <Widget label="Tap pieces to remove them" foot={verdict}>
      <div className={`flex flex-wrap items-end gap-x-2.5 gap-y-8 pt-5 ${shaking === "row" ? "duo-shake" : ""}`}>
        {CHUNKS.map((c) => {
          const out = removed.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={out}
              aria-label={`${c.text} (${c.label}). ${out ? "Removed, tap to restore" : "Tap to remove"}`}
              onClick={() => toggle(c.id)}
              data-state={out ? "off" : core ? "right" : undefined}
              className="duo-tile px-4 py-2.5 text-[18px] sm:text-[20px]"
            >
              <AnimatePresence>
                {labels && (
                  <motion.span
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.18 }}
                    className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-extrabold uppercase tracking-[0.08em]"
                    style={{ color: c.essential ? GREEN.c : "#a1a1a6" }}
                  >
                    {c.label}
                  </motion.span>
                )}
              </AnimatePresence>
              <span className={out ? "line-through decoration-2" : ""}>{c.text}</span>
            </button>
          );
        })}
      </div>
      <Steps
        items={[
          { label: "Remove the extras", done: done || reachedCore },
          { label: "Break it once (on purpose!)", done: done || broke },
        ]}
      />
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => setLabels((v) => !v)} className="duo-btn duo-btn--white duo-btn--sm">
          {labels ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          {labels ? "Hide labels" : "Show labels"}
        </button>
        {removed.length > 0 && (
          <button type="button" onClick={() => setRemoved([])} className="duo-btn duo-btn--white duo-btn--sm">
            <RotateCcw className="size-4" /> Reset
          </button>
        )}
      </div>
    </Widget>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. Can it stand alone?                                                    */
/* -------------------------------------------------------------------------- */

const CLAUSES: { text: ReactNode; stands: boolean; why: string }[] = [
  {
    text: (
      <>
        <b className="font-extrabold" style={{ color: ORANGE.c }}>Because</b> the researchers published their findings
      </>
    ),
    stands: false,
    why: "“Because” turns it into a dependent clause. It promises a result that never arrives.",
  },
  {
    text: "The researchers published their findings",
    stands: true,
    why: "Subject (the researchers) plus verb (published), and no word that leaves you waiting.",
  },
  {
    text: (
      <>
        <b className="font-extrabold" style={{ color: ORANGE.c }}>Although</b> the sample was small
      </>
    ),
    stands: false,
    why: "“Although” sets up a contrast and needs a main clause to finish the thought.",
  },
  { text: "The committee approved the plan", stands: true, why: "A complete thought: who did what." },
  {
    text: (
      <>
        The study, <b className="font-extrabold" style={{ color: ORANGE.c }}>which</b> lasted ten years
      </>
    ),
    stands: false,
    why: "“The study” never gets a main verb. “which lasted ten years” only describes it.",
  },
];

function StandAloneQuiz() {
  const p = useLessonProgress();
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<boolean | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [streak, setStreak] = useState(0);
  const { shaking, shake } = useShake();
  const finished = i >= CLAUSES.length;
  const q = CLAUSES[Math.min(i, CLAUSES.length - 1)]!;
  const right = pick !== null && pick === q.stands;
  const score = results.filter(Boolean).length;

  const choose = (v: boolean) => {
    if (pick !== null) return;
    setPick(v);
    const ok = v === q.stands;
    setResults((r) => [...r, ok]);
    setStreak((s) => (ok ? s + 1 : 0));
    p.answer(ok);
    if (!ok) shake(String(v));
  };
  const next = () => {
    setPick(null);
    const n = i + 1;
    setI(n);
    if (n >= CLAUSES.length) p.complete("lesson-02");
  };
  const restart = () => {
    setI(0);
    setPick(null);
    setResults([]);
    setStreak(0);
  };

  return (
    <Widget
      label={finished ? "Your result" : "Can it stand alone?"}
      foot={
        pick !== null && !finished ? (
          <Verdict
            k={`q${i}`}
            ok={right}
            title={right ? (streak >= 3 ? `${streak} in a row!` : "Nailed it!") : q.stands ? "It can stand alone" : "It needs more"}
            body={q.why}
          />
        ) : null
      }
    >
      {/* Progress pips */}
      <div className="mb-6 flex gap-1.5" aria-hidden="true">
        {CLAUSES.map((_, n) => (
          <span
            key={n}
            className="h-2.5 flex-1 rounded-full transition-colors duration-300"
            style={{
              background: results[n] === undefined ? (n === i ? "#c7c7cc" : "#e5e5ea") : results[n] ? GREEN.c : ORANGE.c,
            }}
          />
        ))}
      </div>

      {finished ? (
        <motion.div
          initial={reduce ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", bounce: 0.45, duration: 0.5 }}
          className="text-center"
        >
          <p className="text-[48px] font-extrabold tabular-nums tracking-[-0.03em]" style={{ color: score >= 4 ? GREEN.c : "#1d1d1f" }}>
            {score}/{CLAUSES.length}
          </p>
          <p className="mx-auto mt-1 max-w-[30rem] text-[15px] text-[#6e6e73]">
            {score === CLAUSES.length
              ? "Perfect! You can spot a complete thought."
              : "Watch for words like because, although and which. They make a clause lean on another one."}
          </p>
          <button type="button" onClick={restart} className="duo-btn duo-btn--white duo-btn--sm mt-5">
            <RotateCcw className="size-4" /> Play again
          </button>
        </motion.div>
      ) : (
        <>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={i}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: -30 }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }}
              className="text-center text-[22px] font-semibold leading-snug tracking-[-0.015em] text-[#1d1d1f] sm:text-[26px]"
            >
              {q.text}.
            </motion.p>
          </AnimatePresence>
          <div className="mt-8 grid grid-cols-2 gap-3">
            {[
              { v: true, label: "Stands alone" },
              { v: false, label: "Needs more" },
            ].map((o) => {
              const chosen = pick === o.v;
              const correct = pick !== null && o.v === q.stands;
              return (
                <button
                  key={o.label}
                  type="button"
                  disabled={pick !== null}
                  onClick={() => choose(o.v)}
                  data-state={correct ? "right" : chosen ? "wrong" : pick !== null ? "off" : undefined}
                  className={`duo-tile h-14 text-[16px] font-bold ${shaking === String(o.v) ? "duo-shake" : ""} ${correct ? "duo-pop" : ""}`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
          {pick !== null && (
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={next} className={`duo-btn duo-btn--sm ${right ? "" : "duo-btn--white"}`} autoFocus>
                {i + 1 < CLAUSES.length ? "Next" : "See result"} <ArrowRight className="size-4" strokeWidth={3} />
              </button>
            </div>
          )}
        </>
      )}
    </Widget>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. The semicolon wall                                                     */
/* -------------------------------------------------------------------------- */

function SemicolonWall() {
  const p = useLessonProgress();
  const reduce = useReducedMotion();
  const [wall, setWall] = useState(false);
  const [leftBroken, setLeftBroken] = useState(false);
  const [built, setBuilt] = useState(false);
  const [crashed, setCrashed] = useState(false);
  const { shaking, shake } = useShake();
  const ok = wall && !leftBroken;

  const check = (w: boolean, broken: boolean) => {
    if (!w) return;
    if (broken) {
      setCrashed(true);
      shake("wall");
      p.sound("wrong");
      if (built) p.complete("lesson-03");
    } else {
      setBuilt(true);
      p.tap();
      if (crashed) p.complete("lesson-03");
    }
  };

  return (
    <Widget
      label="Tap the gap to place a semicolon"
      foot={
        wall ? (
          <Verdict
            k={ok ? "ok" : "bad"}
            ok={ok}
            title={ok ? "The wall holds!" : "Crash! The wall fell over"}
            body={
              ok
                ? "Complete ; complete. Both sides can stand alone, so the semicolon works."
                : "“Because the experiment was successful” can’t stand alone. A semicolon needs a complete thought on BOTH sides."
            }
          />
        ) : null
      }
    >
      <div className={`flex flex-col items-center gap-3 md:flex-row md:justify-center ${shaking === "wall" ? "duo-shake" : ""}`}>
        <span className="duo-tile px-4 py-2.5 text-[18px] sm:text-[20px]" data-state={wall ? (leftBroken ? "wrong" : "right") : undefined}>
          {leftBroken && <span style={{ color: ORANGE.c }}>Because </span>}
          {leftBroken ? "the" : "The"} experiment was successful
        </span>
        <button
          type="button"
          aria-pressed={wall}
          aria-label={wall ? "Remove the semicolon" : "Place a semicolon"}
          onClick={() => {
            const w = !wall;
            setWall(w);
            if (w) check(true, leftBroken);
            else p.tap();
          }}
          className={wall ? "duo-btn !h-14 !w-14 !p-0 !text-[30px]" : "duo-tile grid !h-14 !w-14 place-items-center !border-dashed text-[26px] !text-[#a1a1a6]"}
          style={wall ? ({ "--c": "#1d1d1f", "--d": "#000" } as CSSProperties) : undefined}
        >
          <motion.span
            key={String(wall)}
            initial={reduce ? false : { scale: 0.3, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", bounce: 0.55, duration: 0.45 }}
            className="-mt-1 block"
          >
            {wall ? ";" : "+"}
          </motion.span>
        </button>
        <span className="duo-tile px-4 py-2.5 text-[18px] sm:text-[20px]" data-state={wall ? "right" : undefined}>
          the researchers published the results.
        </span>
      </div>
      <Steps
        items={[
          { label: "Build the wall", done: built || p.isDone("lesson-03") },
          { label: "Try it with “Because”", done: crashed || p.isDone("lesson-03") },
        ]}
      />
      <div className="mt-5 flex">
        <button
          type="button"
          onClick={() => {
            const b = !leftBroken;
            setLeftBroken(b);
            check(wall, b);
            if (!wall) p.tap();
          }}
          aria-pressed={leftBroken}
          className="duo-btn duo-btn--white duo-btn--sm"
        >
          {leftBroken ? "Remove “Because”" : "Add “Because” to the left side"}
        </button>
      </div>
    </Widget>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. Period vs semicolon                                                    */
/* -------------------------------------------------------------------------- */

const SHORTCUT = [
  { id: "semi", label: "Pick the semicolon one", ok: false },
  { id: "period", label: "Pick the period one", ok: false },
  { id: "neither", label: "Neither can be right", ok: true },
];

function PunctuationToggle() {
  const p = useLessonProgress();
  const [semi, setSemi] = useState(false);
  const [swaps, setSwaps] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const { shaking, shake } = useShake();

  const pick = (o: (typeof SHORTCUT)[number]) => {
    if (solved || wrong.includes(o.id)) return;
    p.answer(o.ok);
    if (o.ok) {
      setSolved(true);
      p.complete("lesson-04");
    } else {
      setWrong((w) => [...w, o.id]);
      shake(o.id);
    }
  };

  return (
    <Widget
      label="Tap the punctuation to swap it"
      foot={
        solved ? (
          <Verdict k="solved" ok title="Test-day shortcut unlocked!" body="Period and semicolon are interchangeable here, and the SAT never has two right answers. Cross both out." />
        ) : wrong.length ? (
          <Verdict k={`w${wrong.length}`} ok={false} title="Not quite" body="Swap the punctuation again. Does either version break the sentence?" />
        ) : null
      }
    >
      <p className="text-center text-[22px] font-semibold leading-relaxed tracking-[-0.015em] text-[#1d1d1f] sm:text-[26px]">
        The experiment was successful
        <button
          type="button"
          onClick={() => {
            setSemi((s) => !s);
            setSwaps((n) => n + 1);
            p.tap();
          }}
          aria-label={semi ? "Semicolon. Tap to switch to a period" : "Period. Tap to switch to a semicolon"}
          className="duo-tile mx-1 inline-grid h-11 w-10 translate-y-1 place-items-center align-baseline text-[28px] !font-extrabold"
        >
          <motion.span key={String(semi)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.6, duration: 0.4 }} className="-mt-2 block">
            {semi ? ";" : "."}
          </motion.span>
        </button>{" "}
        <span>{semi ? "t" : "T"}</span>he researchers published the results.
      </p>
      <p className="mt-3 text-center text-[13px] font-bold text-[#a1a1a6]">
        {swaps === 0 ? "Tap the punctuation mark" : "Both are correct ✓ Only the capital letter changes."}
      </p>

      <div className="mt-8 border-t-2 border-dashed border-[#e5e5ea] pt-6">
        <p className="text-[15px] font-bold text-[#1d1d1f]">
          On the SAT, two answer choices are identical except one uses a period and one uses a semicolon. What do you do?
        </p>
        <div className="mt-4 grid gap-2.5">
          {SHORTCUT.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => pick(o)}
              disabled={solved || wrong.includes(o.id)}
              data-state={solved && o.ok ? "right" : wrong.includes(o.id) ? "wrong" : solved ? "off" : undefined}
              className={`duo-tile px-4 py-3.5 text-left text-[15px] font-bold ${shaking === o.id ? "duo-shake" : ""} ${solved && o.ok ? "duo-pop" : ""}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    </Widget>
  );
}

/* -------------------------------------------------------------------------- */
/*  5. Comma splices                                                          */
/* -------------------------------------------------------------------------- */

const JOINERS = [
  { word: "so", ok: true, why: "“So” is a FANBOYS word. Comma + so joins two complete thoughts and shows cause and effect." },
  { word: "however", ok: false, why: "“However” isn’t a FANBOYS word. With only a comma before it, this is still a comma splice. You’d need “; however,”." },
  { word: "and", ok: true, why: "“And” is a FANBOYS word, so this is grammatical. “So” shows the logic even better." },
  { word: "then", ok: false, why: "“Then” is an adverb, not a conjunction. A comma plus “then” is a classic SAT comma splice." },
];

function FanboysBuilder() {
  const p = useLessonProgress();
  const [pick, setPick] = useState<string | null>(null);
  const [tried, setTried] = useState<string[]>([]);
  const { shaking, shake } = useShake();
  const j = JOINERS.find((x) => x.word === pick);
  const fixed = Boolean(j?.ok);

  const choose = (x: (typeof JOINERS)[number]) => {
    setPick(x.word);
    if (!tried.includes(x.word)) {
      setTried((t) => [...t, x.word]);
      p.answer(x.ok);
    } else p.tap();
    if (x.ok) p.complete("lesson-05");
    else shake("slot");
  };

  return (
    <Widget
      label="Drop a word into the gap"
      foot={
        j ? (
          <Verdict k={j.word} ok={j.ok} title={j.ok ? "Fixed it!" : "Still a comma splice"} body={j.why} />
        ) : (
          <Verdict k="splice" ok={false} title="Comma splice spotted" body="A comma alone can’t join two complete sentences. Pick a word to fix it." />
        )
      }
    >
      <p className="text-[20px] font-semibold leading-[1.9] tracking-[-0.01em] text-[#1d1d1f] sm:text-[23px]">
        The experiment was successful,{" "}
        <motion.span
          key={pick ?? "empty"}
          initial={pick ? { scale: 0.6, y: -10 } : false}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: "spring", bounce: 0.55, duration: 0.45 }}
          className={`inline-block min-w-[5.5rem] rounded-xl border-2 px-2.5 text-center align-middle leading-[1.6] ${shaking === "slot" ? "duo-shake" : ""}`}
          style={{
            background: j ? (j.ok ? GREEN.t : ORANGE.t) : "transparent",
            color: j ? (j.ok ? GREEN.d : ORANGE.d) : "#a1a1a6",
            borderColor: j ? (j.ok ? GREEN.c : ORANGE.c) : "#c7c7cc",
            borderStyle: j ? "solid" : "dashed",
          }}
        >
          {pick ?? "?"}
        </motion.span>{" "}
        the researchers published the results.
      </p>
      <div role="radiogroup" aria-label="Joining word" className="mt-6 flex flex-wrap gap-2.5">
        {JOINERS.map((x) => {
          const triedWrong = tried.includes(x.word) && !x.ok;
          return (
            <button
              key={x.word}
              type="button"
              role="radio"
              aria-checked={pick === x.word}
              onClick={() => choose(x)}
              data-state={pick === x.word ? (x.ok ? "right" : "wrong") : triedWrong ? "off" : undefined}
              className="duo-tile h-12 px-5 text-[16px] font-bold"
            >
              {x.word}
            </button>
          );
        })}
      </div>
      {fixed && !tried.every((w) => JOINERS.find((x) => x.word === w)?.ok) && (
        <p className="mt-4 text-[13px] font-bold text-[#a1a1a6]">Tip: try the other words too. The traps are worth seeing.</p>
      )}
    </Widget>
  );
}

/* -------------------------------------------------------------------------- */
/*  Cheat sheet, finish line and AI prompt                                    */
/* -------------------------------------------------------------------------- */

const RULES: { form: string; ok: boolean; note: string }[] = [
  { form: "Complete. Complete.", ok: true, note: "Period" },
  { form: "Complete; complete.", ok: true, note: "Semicolon" },
  { form: "Complete, and complete.", ok: true, note: "Comma + FANBOYS" },
  { form: "Complete: complete.", ok: true, note: "Colon, if part two explains part one" },
  { form: "Complete, complete.", ok: false, note: "Comma splice" },
  { form: "Fragment; complete.", ok: false, note: "Semicolon with a fragment" },
];

function CheatSheet() {
  return (
    <div className="my-8 overflow-hidden rounded-[24px] border-2 border-[#e5e5ea]">
      <p className="flex items-center gap-2 bg-[#fbfbfc] px-5 py-3 text-[12px] font-extrabold uppercase tracking-[0.08em] text-[#a1a1a6] sm:px-6">
        <Sparkles className="size-4 text-[#ffb21e]" /> Cheat sheet
      </p>
      {RULES.map((r) => {
        const h = r.ok ? GREEN : ORANGE;
        return (
          <div key={r.form} className="flex items-center gap-3.5 border-t-2 border-[#f0f0f3] px-5 py-3.5 sm:px-6">
            <span className="grid size-6 shrink-0 place-items-center rounded-full" style={{ background: h.c, color: "#fff" }}>
              {r.ok ? <Check className="size-3.5" strokeWidth={3.5} /> : <X className="size-3.5" strokeWidth={3.5} />}
            </span>
            <code className="font-mono text-[14.5px] font-semibold text-[#1d1d1f]">{r.form}</code>
            <span className="ml-auto text-right text-[13px] text-[#86868b]">{r.note}</span>
          </div>
        );
      })}
    </div>
  );
}

function FinishLine() {
  const p = useLessonProgress();
  const remaining = p.lesson.parts.filter((x) => !x.finish && !p.isDone(x.id));

  if (!p.finished) {
    return (
      <div className="mt-6 rounded-[24px] border-2 border-dashed border-[#d1d1d6] p-6 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#f0f0f3] text-[#a1a1a6]">
          <Lock className="size-6" strokeWidth={2.5} />
        </span>
        <p className="mt-3 text-[18px] font-extrabold text-[#1d1d1f]">Trophy locked</p>
        <p className="mt-1 text-[14px] text-[#86868b]">
          Finish {remaining.length} more part{remaining.length === 1 ? "" : "s"} to unlock it.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {remaining.map((r) => (
            <button key={r.id} type="button" onClick={() => p.goTo(r.id)} className="duo-btn duo-btn--white duo-btn--sm">
              {r.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 overflow-hidden rounded-[24px] border-2 border-[#ffe7b3] bg-[#fff8e8]">
      <div className="flex items-center gap-4 p-6">
        <div className="relative size-20 shrink-0">
          <Image src="/character/yoga-horse.png" alt="" fill sizes="80px" className="duo-bob object-contain" />
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.08em] text-[#b77900]">
            <Trophy className="size-4" /> Lesson complete
          </p>
          <p className="mt-1 text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-[#1d1d1f]">
            {p.progress.xp} XP earned. Now prove it on real questions.
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2.5 border-t-2 border-[#ffe7b3] bg-white/60 p-4 sm:flex-row">
        <Link href={practiceHref(LESSON.section, LESSON.domain, LESSON.skill)} className="duo-btn flex-1">
          Practice Boundaries <ArrowRight className="size-4" strokeWidth={3} />
        </Link>
        <button type="button" onClick={() => p.setCelebrating(true)} className="duo-btn duo-btn--white flex-1">
          See my stats
        </button>
      </div>
    </div>
  );
}

const PROMPT = `I'm studying sentence boundaries for the digital SAT (Standard English Conventions).

Give me 5 SAT-style sentences, one at a time. For each one:
1. Ask me to find the subject and verb of each clause.
2. Ask whether each clause can stand alone.
3. Have me choose the correct punctuation (period, semicolon, comma + FANBOYS, colon).

Don't give the answer up front. If I'm wrong, give a hint before the explanation.`;

function AiPrompt() {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROMPT);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  };
  return (
    <details className="group mt-6 rounded-[24px] border-2 border-[#e5e5ea] p-5 sm:p-6">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 outline-none [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block text-[16px] font-extrabold text-[#1d1d1f]">Want more drills? Use an AI tutor</span>
          <span className="block text-[13.5px] text-[#86868b]">A ready-made prompt for any AI assistant.</span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-[#a1a1a6] transition-transform group-open:rotate-90" />
      </summary>
      <pre className="mt-5 whitespace-pre-wrap rounded-2xl bg-[#fbfbfc] p-4 font-mono text-[12.5px] leading-relaxed text-[#3a3a3c]">
        {PROMPT}
      </pre>
      <button type="button" onClick={copy} className="duo-btn duo-btn--white duo-btn--sm mt-4" aria-live="polite">
        {state === "copied" ? <Check className="size-4" /> : <Copy className="size-4" />}
        {state === "copied" ? "Copied!" : state === "failed" ? "Select and copy" : "Copy prompt"}
      </button>
    </details>
  );
}

/* -------------------------------------------------------------------------- */
/*  Lesson                                                                    */
/* -------------------------------------------------------------------------- */

const b = (t: string) => <b className="font-bold text-[#1d1d1f]">{t}</b>;

export default function SentenceBoundariesLesson() {
  return (
    <LessonShell lesson={LESSON}>
      <div className="space-y-4 pb-10 text-[17px] leading-[1.7] text-[#3a3a3c]">
        <p>
          Boundaries is one of the two Standard English Conventions skills on the SAT, and every one of its questions
          tests the same idea: where a sentence is allowed to end, and what can join two sentences. You don’t need to
          memorize grammar terms. You need to see which pieces hold a sentence up.
        </p>
        <p>Every part has a goal. Hit it to earn XP and light up the next node on your path.</p>
      </div>

      <LessonPart id="lesson-01" n={1} title="Meet the sentence">
        <p>
          A sentence is built from pieces. Remove some and it survives with less detail. Remove others and it
          collapses. The two it can’t live without are a {b("subject")} (who or what) and a {b("verb")} (what they did).
        </p>
        <SentenceSurgery />
      </LessonPart>

      <LessonPart id="lesson-02" n={2} title="Complete or not?">
        <p>
          A clause that can stand on its own is {b("independent")}. One that leaves you waiting is {b("dependent")},
          usually because it starts with a word like because, although, when, if or which.
        </p>
        <StandAloneQuiz />
      </LessonPart>

      <LessonPart id="lesson-03" n={3} title="The semicolon wall">
        <p>
          Think of a semicolon as a wall that needs a complete sentence on each side to hold it up. If either side is a
          fragment, the wall falls.
        </p>
        <SemicolonWall />
      </LessonPart>

      <LessonPart id="lesson-04" n={4} title="Period vs. semicolon">
        <p>Between two complete sentences, a period and a semicolon do exactly the same job. That gives you a test-day shortcut.</p>
        <PunctuationToggle />
      </LessonPart>

      <LessonPart id="lesson-05" n={5} title="Fixing comma splices">
        <p>
          A comma on its own is too weak to join two complete sentences. That mistake is a {b("comma splice")}, and it’s
          the most common wrong answer in this skill. The fix is a comma plus one of the seven FANBOYS words: for, and,
          nor, but, or, yet, so.
        </p>
        <FanboysBuilder />
        <p>Everything from this lesson, on one card:</p>
        <CheatSheet />
      </LessonPart>

      <LessonPart id="lesson-practice" n={6} title="Finish line">
        <p>Collect your trophy, then lock it in with real questions. Every miss in Question Rush is saved to History.</p>
        <FinishLine />
        <AiPrompt />
      </LessonPart>
    </LessonShell>
  );
}
