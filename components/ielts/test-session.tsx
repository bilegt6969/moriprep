"use client";

import { useAuthUid } from "@/hooks/use-auth-uid";
import {
  clearDraft,
  loadDraft,
  newIeltsAttemptId,
  saveDraft,
  saveIeltsAttempt,
  secondsLeft,
} from "@/lib/ielts/attempts";
import { eachQuestion } from "@/lib/ielts/structure";
import type {
  GradeResult,
  IeltsResponses,
  PublicIeltsTest,
} from "@/types/ielts";
import { HUES, MpRing, MpSegmented, SPRING } from "components/mp/kit";
import { volumeInfo } from "@/data/ielts/volumes";
import { motion } from "framer-motion";
import { useReducedMotion } from "hooks/use-reduced-motion";
import "components/mp/mp.css";
import "./ielts.css";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  Highlighter,
  ChevronRight,
  Clock3,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ListeningPlayer } from "./listening-player";
import { formatBand, formatClock, MODULE_META, prettyTitle, testTitle } from "./module-meta";
import { QuestionGroupView } from "./question-group";
import { clearMarkAt, highlightSelection } from "./highlight";
import { Blocks } from "./rich-text";

type Phase = "loading" | "active" | "submitting" | "review";

/** Runs a reading or listening test: timer, answers, marking and review. */
export function TestSession({
  test,
  backHref,
}: {
  test: PublicIeltsTest;
  backHref: string;
}) {
  const { uid, ready } = useAuthUid();
  const meta = MODULE_META[test.module];
  const questions = useMemo(() => eachQuestion(test), [test]);

  const [phase, setPhase] = useState<Phase>("loading");
  const [responses, setResponses] = useState<IeltsResponses>({});
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [sectionIdx, setSectionIdx] = useState(0);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pane, setPane] = useState<"passage" | "questions">("passage");
  const reduceMotion = useReducedMotion();
  const topRef = useRef<HTMLDivElement>(null);
  const passageRef = useRef<HTMLDivElement>(null);
  const [marking, setMarking] = useState(false);
  const [textSize, setTextSizeState] = useState(1);
  // Bumped on retake so the passages remount without old highlights.
  const [sitting, setSitting] = useState(0);
  useEffect(() => {
    const saved = Number(window.localStorage.getItem("ieltsTextSize"));
    if ([0, 1, 2].includes(saved)) setTextSizeState(saved);
  }, []);
  const setTextSize = (size: number) => {
    setTextSizeState(size);
    window.localStorage.setItem("ieltsTextSize", String(size));
  };
  const onPassageMouseUp = () => {
    if (marking && passageRef.current) highlightSelection(passageRef.current);
  };
  const onPassageClick = (e: React.MouseEvent) => {
    if (marking) clearMarkAt(e.target);
  };
  const questionsRef = useRef<HTMLDivElement>(null);
  // Auto-submit once per sitting, so a failed request can't retry in a loop.
  const autoSubmitted = useRef(false);

  // Restore a draft once we know whose it is, or start the clock.
  useEffect(() => {
    if (!ready) return;
    const draft = loadDraft(test.id, uid);
    const start = draft?.startedAt ?? Date.now();
    setResponses(draft?.responses ?? {});
    setStartedAt(start);
    if (!draft)
      saveDraft(
        { testId: test.id, startedAt: start, responses: {}, essays: {} },
        uid,
      );
    setPhase("active");
  }, [ready, uid, test.id]);

  useEffect(() => {
    if (phase !== "active") return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const setAnswers = useCallback(
    (entries: IeltsResponses) => {
      setResponses((prev) => {
        const next = { ...prev, ...entries };
        saveDraft(
          { testId: test.id, startedAt, responses: next, essays: {} },
          uid,
        );
        return next;
      });
      setConfirming(false);
    },
    [test.id, startedAt, uid],
  );

  const answered = questions.filter(({ n }) =>
    (responses[String(n)] ?? "").trim(),
  ).length;
  const left = startedAt
    ? secondsLeft(startedAt, test.durationMin, now)
    : test.durationMin * 60;

  const submit = useCallback(async () => {
    setPhase("submitting");
    setError(null);
    try {
      const res = await fetch(
        `/api/ielts/tests/${encodeURIComponent(test.id)}/check`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ responses }),
        },
      );
      if (!res.ok)
        throw new Error(
          (await res.json().catch(() => null))?.error ?? `HTTP ${res.status}`,
        );
      const graded = (await res.json()) as GradeResult;
      saveIeltsAttempt(
        {
          id: newIeltsAttemptId(),
          testId: test.id,
          module: test.module,
          volume: test.volume,
          testNo: test.testNo,
          title: test.title,
          date: new Date().toISOString(),
          durationSec: Math.min(
            test.durationMin * 60,
            Math.round((Date.now() - startedAt) / 1000),
          ),
          responses,
          score: graded.score,
          total: graded.total,
          band: graded.band,
          bandScaled: graded.bandScaled,
          results: graded.results,
        },
        uid,
      );
      clearDraft(test.id, uid);
      setResult(graded);
      setPhase("review");
      topRef.current?.scrollIntoView({ block: "start" });
    } catch (e) {
      setError(
        `Couldn't mark your answers (${e instanceof Error ? e.message : "network error"}). They're saved; try again.`,
      );
      setPhase("active");
    }
  }, [responses, startedAt, test, uid]);

  // Time's up: hand the paper in, as an examiner would.
  useEffect(() => {
    if (
      phase === "active" &&
      startedAt &&
      left === 0 &&
      !autoSubmitted.current
    ) {
      autoSubmitted.current = true;
      void submit();
    }
  }, [phase, startedAt, left, submit]);

  const onSubmitClick = () => {
    if (answered < questions.length && !confirming) {
      setConfirming(true);
      return;
    }
    void submit();
  };

  const retake = () => {
    clearDraft(test.id, uid);
    const start = Date.now();
    saveDraft(
      { testId: test.id, startedAt: start, responses: {}, essays: {} },
      uid,
    );
    setResponses({});
    setStartedAt(start);
    setNow(start);
    setResult(null);
    setSectionIdx(0);
    setSitting((n) => n + 1);
    autoSubmitted.current = false;
    setPhase("active");
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const goTo = (n: number) => {
    const idx = test.sections.findIndex((s) =>
      s.groups.some((g) => g.questions.some((q) => q.n === n)),
    );
    if (idx >= 0) setSectionIdx(idx);
    setPane("questions");
    // Wait a frame for the section to render before scrolling.
    requestAnimationFrame(() => {
      const el = document.getElementById(`q-${n}`);
      el?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
      el
        ?.querySelector<HTMLElement>("input, select")
        ?.focus({ preventScroll: true });
    });
  };

  const section = test.sections[sectionIdx];
  const review = phase === "review" && result ? result.results : null;
  const timerTone =
    left <= 60 ? "#c02626" : left <= 300 ? HUES.orange.d : "var(--mp-ink)";
  const book = volumeInfo(test.volume);
  const sectionNums = (i: number) =>
    test.sections[i].groups.flatMap((g) => g.questions.map((q) => q.n));
  const doneIn = (i: number) =>
    sectionNums(i).filter((n) => (responses[String(n)] ?? "").trim()).length;
  const correctIn = (i: number) =>
    sectionNums(i).filter((n) => review?.[String(n)]?.correct).length;
  const pickSection = (i: number) => {
    setSectionIdx(i);
    setPane(test.module === "reading" ? "passage" : "questions");
    passageRef.current?.scrollTo({ top: 0 });
    questionsRef.current?.scrollTo({ top: 0 });
  };

  const tabs = test.sections.length > 1 && (
    <div
      role="tablist"
      aria-label="Sections"
      className="flex w-full gap-1 rounded-full bg-[var(--mp-panel)] p-1 xl:w-auto"
    >
      {test.sections.map((s, i) => {
        const on = i === sectionIdx;
        const total = sectionNums(i).length;
        return (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => pickSection(i)}
            className={`relative flex h-8 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[12px] font-semibold transition-colors duration-150 sm:gap-2 sm:px-3.5 sm:text-[13px] xl:flex-none ${
              on ? "text-[var(--mp-ink)]" : "text-[var(--mp-muted)] [@media(hover:hover)]:hover:text-[var(--mp-ink)]"
            }`}
          >
            {on && (
              <motion.span
                layoutId="ielts-section-tab"
                transition={reduceMotion ? { duration: 0 } : SPRING}
                className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06),0_2px_8px_-2px_rgba(0,0,0,0.1)]"
              />
            )}
            <span className="relative">{s.label}</span>
            <span className="relative hidden text-[11px] font-medium tabular-nums text-[var(--mp-muted)] min-[420px]:inline">
              {review ? `${correctIn(i)}/${total}` : `${doneIn(i)}/${total}`}
            </span>
          </button>
        );
      })}
    </div>
  );

  const groups = (
    <div className="space-y-3">
      {section.groups.map((g) => (
        <QuestionGroupView
          key={g.id}
          group={g}
          responses={responses}
          setAnswers={setAnswers}
          review={review}
          disabled={phase !== "active"}
        />
      ))}
    </div>
  );

  const nav = (
    <QuestionNav
      questions={sectionNums(sectionIdx)}
      responses={responses}
      review={review}
      onPick={goTo}
      label={section.label}
      hasPrev={sectionIdx > 0}
      hasNext={sectionIdx < test.sections.length - 1}
      onPrev={() => pickSection(sectionIdx - 1)}
      onNext={() => pickSection(sectionIdx + 1)}
    />
  );

  return (
    <div ref={topRef} className="mp -mt-2 scroll-mt-20 font-sans antialiased">
      {/* Top bar. Sticky offsets count from the app shell's content edge. */}
      <div className="sticky top-2 z-20 mb-3">
        <div className="relative flex items-center gap-3 overflow-hidden rounded-full bg-white/85 py-2 pl-2 pr-2 shadow-[0_0_0_1px_rgba(18,18,18,0.06),0_8px_24px_-12px_rgba(18,18,18,0.18)] backdrop-blur-xl backdrop-saturate-150">
          <Link
            href={backHref}
            aria-label="Leave the test"
            className="mp-press grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--mp-muted)] [@media(hover:hover)]:hover:bg-[var(--mp-panel)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1 xl:max-w-[18rem]">
            <p className="truncate text-[14px] font-semibold leading-tight">
              {testTitle({
                title: test.title,
                sectionTitles: test.sections.map((s) => s.title ?? s.label),
              })}
            </p>
            <p className="truncate text-[12px] text-[var(--mp-muted)]">
              <span style={{ color: HUES[meta.hue].d }}>{meta.label}</span> ·{" "}
              {book.title} · Test {test.testNo}
            </p>
          </div>
          <div className="hidden min-w-0 flex-1 justify-center xl:flex">{tabs}</div>

          {phase === "review" && result ? (
            <>
              <span className="hidden text-[13px] font-semibold tabular-nums sm:inline">
                {result.score}/{result.total} · band {formatBand(result.band)}
              </span>
              <button
                type="button"
                onClick={retake}
                className="mp-btn mp-btn--soft mp-btn--sm mp-press"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retake
              </button>
            </>
          ) : (
            <>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 text-[14px] font-semibold tabular-nums"
                style={{ color: timerTone }}
                role="timer"
                aria-label={`${Math.ceil(left / 60)} minutes left`}
              >
                <Clock3 className="h-4 w-4" />
                {formatClock(left)}
              </span>
              <button
                type="button"
                onClick={onSubmitClick}
                disabled={phase !== "active"}
                className="mp-btn mp-btn--ink mp-btn--sm mp-press whitespace-nowrap"
              >
                {phase === "submitting"
                  ? "Marking…"
                  : confirming
                    ? `Submit, ${questions.length - answered} blank`
                    : "Submit"}
              </button>
            </>
          )}
          {/* Overall progress, as a hairline along the bottom of the bar. */}
          <span
            aria-hidden="true"
            className="absolute inset-x-6 bottom-0 h-[2px] overflow-hidden rounded-full bg-[var(--mp-line)]"
          >
            <span
              className="block h-full rounded-full transition-[width] duration-300 ease-out"
              style={{
                width: `${(answered / Math.max(1, questions.length)) * 100}%`,
                background: HUES[meta.hue].c,
              }}
            />
          </span>
        </div>
        {tabs && <div className="mt-2 flex xl:hidden">{tabs}</div>}
        {error && (
          <p
            role="alert"
            className="mt-2 rounded-2xl bg-[#fdecec] px-4 py-2.5 text-[13px] font-medium text-[#c02626]"
          >
            {error}
          </p>
        )}
      </div>

      {/* Shown straight away; inputs unlock once the saved draft is restored. */}
      <div aria-busy={phase === "loading"}>
        {result && <ResultCard result={result} module={test.module} />}

        {test.module === "reading" ? (
          <>
            {/* Phones: one pane at a time, switched from a floating pill. */}
            <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center lg:hidden">
              <div className="pointer-events-auto rounded-full bg-white/80 p-1 shadow-[0_0_0_1px_rgba(18,18,18,0.06),0_12px_32px_-12px_rgba(18,18,18,0.35)] backdrop-blur-xl backdrop-saturate-150">
                <MpSegmented
                  label="Show"
                  value={pane}
                  onChange={(v) => {
                    setPane(v);
                    topRef.current?.scrollIntoView({ block: "start" });
                  }}
                  options={[
                    { value: "passage", label: "Passage" },
                    {
                      value: "questions",
                      label: `Questions ${doneIn(sectionIdx)}/${sectionNums(sectionIdx).length}`,
                    },
                  ]}
                />
              </div>
            </div>
            <div className="grid gap-3 pb-20 lg:h-[calc(100dvh-11rem)] lg:pb-0 lg:min-h-[32rem] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
              <article
                className={`${pane === "passage" ? "flex" : "hidden"} min-h-0 flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_0_0_1px_rgba(18,18,18,0.06)] lg:flex`}
              >
                {/* Reader bar: where you are, plus the reading tools. */}
                <div className="flex items-center gap-2 border-b border-[var(--mp-line)] px-4 py-2.5 md:px-6">
                  <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[var(--mp-muted)]">
                    <span style={{ color: HUES[meta.hue].d }}>{section.label}</span>
                    {section.title ? ` · ${prettyTitle(section.title)}` : ""}
                  </p>
                  <div
                    role="group"
                    aria-label="Text size"
                    className="flex items-center rounded-full bg-[var(--mp-panel)] p-0.5"
                  >
                    {[0, 1, 2].map((size) => (
                      <button
                        key={size}
                        type="button"
                        aria-label={["Small text", "Medium text", "Large text"][size]}
                        aria-pressed={textSize === size}
                        onClick={() => setTextSize(size)}
                        className={`grid h-7 w-8 place-items-center rounded-full font-semibold transition-[background-color,color,box-shadow] duration-150 ${
                          textSize === size
                            ? "bg-white text-[var(--mp-ink)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                            : "text-[var(--mp-muted)]"
                        }`}
                        style={{ fontSize: [11, 13, 16][size] }}
                      >
                        A
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-pressed={marking}
                    onClick={() => setMarking((m) => !m)}
                    className={`mp-press inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-[background-color,color] duration-150 ${
                      marking
                        ? "bg-[#ffe066] text-[#5c4400]"
                        : "bg-[var(--mp-panel)] text-[var(--mp-ink-2)]"
                    }`}
                  >
                    <Highlighter className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Highlight</span>
                  </button>
                </div>
                <div
                  ref={passageRef}
                  onMouseUp={onPassageMouseUp}
                  onClick={onPassageClick}
                  data-marking={marking || undefined}
                  className="ielts-passage min-h-0 flex-1 px-5 py-7 md:px-10 md:py-9 lg:overflow-y-auto lg:overscroll-contain"
                >
                  {test.sections.map((s, i) => (
                    <div key={`${s.id}-${sitting}`} hidden={i !== sectionIdx}>
                      <PassageBody
                        label={s.label}
                        title={s.title ? prettyTitle(s.title) : undefined}
                        body={s.body}
                        textSize={textSize}
                      />
                    </div>
                  ))}
                  {marking && (
                    <p className="mx-auto mt-8 max-w-[66ch] text-[12px] text-[var(--mp-muted)]">
                      Select text to highlight it. Click a highlight to remove it.
                    </p>
                  )}
                  {sectionIdx < test.sections.length - 1 && (
                    <div className="mx-auto max-w-[66ch]">
                      <button
                        type="button"
                        onClick={() => setPane("questions")}
                        className="mp-btn mp-btn--soft mp-press mt-10 lg:hidden"
                      >
                        Answer questions {sectionNums(sectionIdx)[0]}–
                        {sectionNums(sectionIdx).at(-1)}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
              <div
                ref={questionsRef}
                className={`${pane === "questions" ? "flex" : "hidden"} min-w-0 flex-col rounded-[28px] bg-[var(--mp-panel)] p-2 md:p-3 lg:flex lg:overflow-y-auto lg:overscroll-contain`}
              >
                <div className="flex-1">{groups}</div>
                {nav}
              </div>
            </div>
          </>
        ) : (
          <div className="mx-auto max-w-[760px]">
            <p className="mp-eyebrow" style={{ color: HUES[meta.hue].c }}>
              {section.label}
            </p>
            {section.title && (
              <h1 className="mp-h2 mb-5 mt-1.5">{section.title}</h1>
            )}
            {section.audio && (
              <ListeningPlayer
                audio={section.audio}
                revealTranscript={phase === "review"}
              />
            )}
            <div className="mt-6 rounded-[28px] bg-[var(--mp-panel)] p-2 md:p-3">
              {groups}
              {nav}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultCard({
  result,
  module,
}: {
  result: GradeResult;
  module: PublicIeltsTest["module"];
}) {
  const hue = MODULE_META[module].hue;
  return (
    <div className="mb-3 flex items-center gap-5 rounded-[28px] bg-[var(--mp-panel)] p-4 md:gap-6 md:px-6">
      <MpRing
        value={result.total ? result.score / result.total : 0}
        hue={hue}
        size={76}
        stroke={8}
      >
        <div className="text-center">
          <p className="mp-num text-[20px] leading-none">{result.score}</p>
          <p className="mt-0.5 text-[11px] font-medium text-[var(--mp-muted)]">
            of {result.total}
          </p>
        </div>
      </MpRing>
      <div className="min-w-0">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em]" style={{ color: HUES[hue].d }}>
          {result.bandScaled ? "Estimated band" : "Band score"}
        </p>
        <p className="text-[40px] font-semibold leading-none tracking-[-0.04em] tabular-nums">
          {formatBand(result.band)}
        </p>
        <p className="mt-1.5 text-[13px] text-[var(--mp-muted)]">
          {result.bandScaled
            ? `Scaled from ${result.total} questions, so treat it as a rough guide.`
            : "From the published raw-score table."}{" "}
          Green is the right answer; red is where you went wrong.
        </p>
      </div>
    </div>
  );
}

function QuestionNav({
  questions,
  responses,
  review,
  onPick,
  label,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
}: {
  questions: number[];
  responses: IeltsResponses;
  review: GradeResult["results"] | null;
  onPick: (n: number) => void;
  label: string;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <nav
      aria-label={`${label} questions`}
      className="z-10 mt-3 pt-1 lg:sticky lg:bottom-0"
    >
      <div className="flex items-center gap-1.5 rounded-[22px] bg-white/85 p-1.5 shadow-[0_0_0_1px_rgba(18,18,18,0.06),0_8px_24px_-12px_rgba(18,18,18,0.2)] backdrop-blur-xl backdrop-saturate-150">
        <button
          type="button"
          onClick={onPrev}
          disabled={!hasPrev}
          aria-label="Previous section"
          className="mp-press grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--mp-ink-2)] disabled:opacity-30 [@media(hover:hover)]:hover:bg-[var(--mp-panel)]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex min-w-0 flex-1 [justify-content:safe_center] gap-0.5 overflow-x-auto [scrollbar-width:none]">
          {questions.map((n) => {
            const r = review?.[String(n)];
            const done = (responses[String(n)] ?? "").trim() !== "";
            const tone = r
              ? r.correct
                ? "bg-[var(--mp-green-t)] text-[#17864b]"
                : "bg-[#fdecec] text-[#c02626]"
              : done
                ? "bg-[var(--mp-ink)] text-white"
                : "text-[var(--mp-ink-2)] [@media(hover:hover)]:hover:bg-[var(--mp-panel)]";
            return (
              <button
                key={n}
                type="button"
                onClick={() => onPick(n)}
                aria-label={`Go to question ${n}${r ? (r.correct ? ", correct" : ", incorrect") : done ? ", answered" : ""}`}
                className={`mp-press grid h-7 min-w-7 shrink-0 place-items-center rounded-full px-1 text-[12px] font-semibold tabular-nums transition-colors duration-150 ${tone}`}
              >
                {n}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onNext}
          disabled={!hasNext}
          aria-label="Next section"
          className="mp-press grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--mp-ink-2)] disabled:opacity-30 [@media(hover:hover)]:hover:bg-[var(--mp-panel)]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}

/**
 * One passage. Memoised so the once-a-second timer never re-renders it:
 * highlights live in its DOM and would otherwise be at risk.
 */
const PassageBody = memo(function PassageBody({
  label,
  title,
  body,
  textSize,
}: {
  label: string;
  title?: string;
  body?: PublicIeltsTest["sections"][number]["body"];
  textSize: number;
}) {
  return (
    <div className="mx-auto max-w-[66ch]">
      {/* The reader bar above already names the passage. */}
      <h1 className="sr-only">{label}</h1>
      {title && (
        <h2 className="text-[28px] font-bold leading-[1.1] tracking-[-0.03em] text-[var(--mp-ink)] md:text-[34px]">
          {title}
        </h2>
      )}
      <Blocks
        blocks={body ?? []}
        className={`${title ? "mt-6" : ""} text-[var(--mp-ink-2)] ${
          ["text-[15px] leading-[1.7]", "text-[17px] leading-[1.75]", "text-[20px] leading-[1.75]"][textSize]
        }`}
      />
    </div>
  );
});
