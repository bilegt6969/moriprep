"use client";

import { useAuthUid } from "@/hooks/use-auth-uid";
import {
  attemptBand,
  clearDraft,
  latestAttempts,
  loadDraft,
  loadIeltsAttempts,
  newIeltsAttemptId,
  saveDraft,
  saveIeltsAttempt,
  type IeltsAttempt,
} from "@/lib/ielts/attempts";
import { nextBand, rawRangeFor } from "@/lib/ielts/band-score";
import { eachQuestion } from "@/lib/ielts/structure";
import type {
  GradeResult,
  IeltsResponses,
  PublicIeltsTest,
} from "@/types/ielts";
import { HUES, MpBar, MpRing, MpSegmented, SPRING } from "components/mp/kit";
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
import { PaperIntro, shortDate, usePaperClock } from "./paper-intro";
import { QuestionGroupView } from "./question-group";
import { clearMarkAt, highlightSelection } from "./highlight";
import { Blocks } from "./rich-text";

type Phase = "loading" | "ready" | "active" | "submitting" | "review";

const TYPE_NAME: Record<string, string> = {
  tfng: "True / False / Not Given",
  ynng: "Yes / No / Not Given",
  "mcq-single": "Multiple choice",
  "mcq-multi": "Multiple choice",
  matching: "Matching",
  "matching-headings": "Matching headings",
  completion: "Completion",
  "short-answer": "Short answer",
};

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
  // Seconds already on the clock when this sitting began (from a draft).
  const [clockFrom, setClockFrom] = useState(0);
  const [draftLeft, setDraftLeft] = useState<number | null>(null);
  const [last, setLast] = useState<IeltsAttempt | null>(null);
  const elapsed = usePaperClock(phase === "active", clockFrom);
  const elapsedRef = useRef(0);
  elapsedRef.current = elapsed;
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

  const fullSec = test.durationMin * 60;

  // Once we know whose paper it is: any paused draft, and the last attempt.
  // Nothing is timed until the student presses Start.
  useEffect(() => {
    if (!ready) return;
    const draft = loadDraft(test.id, uid);
    setResponses(draft?.responses ?? {});
    setStartedAt(draft?.startedAt ?? 0);
    setDraftLeft(draft ? Math.max(0, fullSec - (draft.elapsedSec ?? 0)) : null);
    setClockFrom(draft?.elapsedSec ?? 0);
    setLast(latestAttempts(loadIeltsAttempts(uid)).get(test.id) ?? null);
    setPhase("ready");
  }, [ready, uid, test.id, fullSec]);

  const persist = useCallback(
    (next: IeltsResponses, start: number) =>
      saveDraft(
        {
          testId: test.id,
          startedAt: start,
          elapsedSec: elapsedRef.current,
          responses: next,
          essays: {},
        },
        uid,
      ),
    [test.id, uid],
  );

  // Keep the saved clock current, so leaving the page pauses it here.
  useEffect(() => {
    if (phase === "active" && startedAt) persist(responses, startedAt);
    // Only the clock moving should trigger this save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed]);

  const setAnswers = useCallback(
    (entries: IeltsResponses) => {
      setResponses((prev) => {
        const next = { ...prev, ...entries };
        persist(next, startedAt);
        return next;
      });
      setConfirming(false);
    },
    [persist, startedAt],
  );

  const begin = (fresh: boolean) => {
    const start = fresh || !startedAt ? Date.now() : startedAt;
    const from = fresh ? 0 : clockFrom;
    if (fresh) {
      clearDraft(test.id, uid);
      setResponses({});
    }
    elapsedRef.current = from;
    saveDraft(
      {
        testId: test.id,
        startedAt: start,
        elapsedSec: from,
        responses: fresh ? {} : responses,
        essays: {},
      },
      uid,
    );
    setStartedAt(start);
    setClockFrom(from);
    setResult(null);
    setSectionIdx(0);
    setSitting((n) => n + 1);
    autoSubmitted.current = false;
    setPhase("active");
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const reviewLast = () => {
    if (!last?.results || typeof last.score !== "number") return;
    setResponses(last.responses ?? {});
    const band = attemptBand(last);
    setResult({
      score: last.score,
      total: last.total ?? questions.length,
      results: last.results,
      band,
      bandBasis: band === null ? null : last.bandBasis === "estimate" ? "estimate" : "official",
    });
    setSectionIdx(0);
    setPhase("review");
  };

  const answered = questions.filter(({ n }) =>
    (responses[String(n)] ?? "").trim(),
  ).length;
  const left = Math.max(0, fullSec - elapsed);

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
          durationSec: Math.min(fullSec, elapsedRef.current),
          responses,
          score: graded.score,
          total: graded.total,
          ...(graded.band !== null
            ? { band: graded.band, bandBasis: graded.bandBasis ?? "official" }
            : {}),
          results: graded.results,
        },
        uid,
      );
      clearDraft(test.id, uid);
      setDraftLeft(null);
      setResult(graded);
      setPhase("review");
      topRef.current?.scrollIntoView({ block: "start" });
    } catch (e) {
      setError(
        `Couldn't mark your answers (${e instanceof Error ? e.message : "network error"}). They're saved; try again.`,
      );
      setPhase("active");
    }
  }, [responses, test, uid, fullSec]);

  // Time's up: hand the paper in, as an examiner would.
  useEffect(() => {
    if (phase === "active" && left === 0 && !autoSubmitted.current) {
      autoSubmitted.current = true;
      void submit();
    }
  }, [phase, left, submit]);

  const onSubmitClick = () => {
    if (answered < questions.length && !confirming) {
      setConfirming(true);
      return;
    }
    void submit();
  };

  const retake = () => begin(true);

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

  const tabs = test.sections.length > 1 && phase !== "loading" && phase !== "ready" && (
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
      sticky={test.module === "reading"}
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
              <span style={{ color: HUES[meta.hue].d }}>{meta.label}</span>
              {", "}
              {book.title}, Test {test.testNo}
            </p>
          </div>
          <div className="hidden min-w-0 flex-1 justify-center xl:flex">{tabs}</div>

          {phase === "loading" || phase === "ready" ? null : phase === "review" && result ? (
            <>
              <span className="whitespace-nowrap px-2 text-[13px] font-semibold tabular-nums">
                {result.score} of {result.total}
                {result.band !== null ? `, band ${formatBand(result.band)}` : ""}
              </span>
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

      {phase === "loading" || phase === "ready" ? (
        <div aria-busy={phase === "loading"}>
          <PaperIntro
            module={test.module}
            heading={`${book.title}, Test ${test.testNo}`}
            lede={
              test.module === "reading"
                ? `${questions.length} questions in ${test.durationMin} minutes. Read each passage and answer as you go; you can move between passages at any time.`
                : `${questions.length} questions in ${test.durationMin} minutes. Play each recording, then answer. On test day you hear each recording once.`
            }
            rows={test.sections.map((s, i) => {
              const ns = sectionNums(i);
              return {
                label: s.label,
                title: s.title ? prettyTitle(s.title) : undefined,
                detail: ns.length === 1 ? `Question ${ns[0]}` : `Questions ${ns[0]}–${ns.at(-1)}`,
              };
            })}
            draftLeftSec={draftLeft}
            onStart={() => begin(false)}
            onStartOver={() => begin(true)}
            last={
              last && typeof last.score === "number" && last.results
                ? {
                    summary: `${shortDate(last.date)}: ${last.score} of ${last.total}${
                      attemptBand(last) !== null ? `, band ${formatBand(attemptBand(last)!)}` : ""
                    }`,
                    onReview: reviewLast,
                  }
                : null
            }
            notes={[
              "Answers save as you type. Leave whenever you need to: the clock pauses and picks up where you left it.",
              "When the time runs out, the paper is handed in as it is.",
              questions.length === 40
                ? `Marked the moment you submit, with the band from the official ${test.module === "reading" ? "Academic Reading" : "Listening"} table.`
                : "Marked the moment you submit. This is a short set, so you get a score rather than a band.",
            ]}
          />
        </div>
      ) : (
      <div>
        {result && (
          <ResultCard
            result={result}
            test={test}
            onRetake={retake}
          />
        )}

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
                    {section.title ? (
                      <span className="ml-2">{prettyTitle(section.title)}</span>
                    ) : null}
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
            <p className="mp-eyebrow mt-6" style={{ color: HUES[meta.hue].d }}>
              {section.label}
            </p>
            {section.title && (
              <h1 className="mp-h2 mb-5 mt-1.5">{section.title}</h1>
            )}
            {section.audio && (
              <ListeningPlayer
                key={`${section.id}-${sitting}`}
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
      )}
    </div>
  );
}

function ResultCard({
  result,
  test,
  onRetake,
}: {
  result: GradeResult;
  test: PublicIeltsTest;
  onRetake: () => void;
}) {
  const hue = MODULE_META[test.module].hue;
  const scored = test.module === "writing" ? null : test.module;
  const range =
    scored && result.band !== null ? rawRangeFor(scored, result.band) : null;
  const next =
    scored && result.band !== null ? nextBand(scored, result.score) : null;
  const table = test.module === "listening" ? "Listening" : "Academic Reading";

  const right = (ns: number[]) => ns.filter((n) => result.results[String(n)]?.correct).length;
  const bySection = test.sections.map((s) => {
    const ns = s.groups.flatMap((g) => g.questions.map((q) => q.n));
    return { label: s.label, right: right(ns), total: ns.length };
  });
  const typeTotals = new Map<string, { right: number; total: number }>();
  for (const s of test.sections)
    for (const g of s.groups) {
      const name = TYPE_NAME[g.type] ?? g.type;
      const ns = g.questions.map((q) => q.n);
      const cur = typeTotals.get(name) ?? { right: 0, total: 0 };
      typeTotals.set(name, { right: cur.right + right(ns), total: cur.total + ns.length });
    }
  const byType = [...typeTotals].sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total);

  return (
    <section aria-label="Your result" className="mp-card mb-3 !p-5 md:!p-7">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
        <MpRing value={result.total ? result.score / result.total : 0} hue={hue} size={92} stroke={9}>
          <div className="text-center">
            <p className="mp-num text-[24px] leading-none">{result.score}</p>
            <p className="mt-1 text-[11.5px] font-medium text-[var(--mp-muted)]">of {result.total}</p>
          </div>
        </MpRing>
        <div className="min-w-0 flex-1 basis-[18rem]">
          {result.band !== null ? (
            <>
              <p className="text-[14px] font-semibold" style={{ color: HUES[hue].d }}>
                {result.bandBasis === "estimate" ? "Estimated band" : "Band"}
              </p>
              <p className="mp-num mt-0.5 text-[48px] leading-none tracking-[-0.04em]">
                {formatBand(result.band)}
              </p>
              <p className="mt-2 max-w-[46ch] text-[14px] leading-snug text-[var(--mp-muted)]">
                {result.bandBasis === "estimate"
                  ? "IELTS publishes no table below band 4, so this one is an estimate."
                  : range
                    ? `On the official ${table} table, ${range[0]} to ${range[1]} correct is band ${formatBand(result.band)}.`
                    : `From the official ${table} table.`}
                {next ? ` ${next.more} more correct would make it ${formatBand(next.band)}.` : ""}
              </p>
            </>
          ) : (
            <>
              <p className="text-[14px] font-semibold" style={{ color: HUES[hue].d }}>Score</p>
              <p className="mp-num mt-0.5 text-[48px] leading-none tracking-[-0.04em]">
                {result.score}
                <span className="text-[24px] text-[var(--mp-muted)]"> of {result.total}</span>
              </p>
              <p className="mt-2 max-w-[46ch] text-[14px] leading-snug text-[var(--mp-muted)]">
                This is a short practice set, so there is no band. Bands come
                from full 40-question papers, like the Cambridge tests.
              </p>
            </>
          )}
        </div>
        <button type="button" onClick={onRetake} className="mp-btn mp-btn--ink mp-btn--sm mp-press">
          <RotateCcw className="h-3.5 w-3.5" /> Take it again
        </button>
      </div>

      <div className="mt-6 grid gap-x-10 gap-y-6 border-t border-[var(--mp-line)] pt-5 md:grid-cols-2">
        <div>
          <h2 className="text-[14px] font-semibold">By {test.module === "reading" ? "passage" : "part"}</h2>
          <ul className="mt-3 space-y-3">
            {bySection.map((s) => (
              <li key={s.label}>
                <div className="flex items-baseline justify-between text-[14px]">
                  <span className="text-[var(--mp-ink-2)]">{s.label}</span>
                  <span className="font-semibold tabular-nums">{s.right} of {s.total}</span>
                </div>
                <MpBar value={s.total ? s.right / s.total : 0} hue={hue} className="mt-1.5" label={`${s.label}: ${s.right} of ${s.total}`} />
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-[14px] font-semibold">By question type, weakest first</h2>
          <ul className="mt-3 divide-y divide-[var(--mp-line)] text-[14px]">
            {byType.map(([name, t]) => (
              <li key={name} className="flex items-baseline justify-between gap-4 py-2 first:pt-0">
                <span className="text-[var(--mp-ink-2)]">{name}</span>
                <span className="font-semibold tabular-nums">{t.right} of {t.total}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-5 text-[13px] text-[var(--mp-muted)]">
        Below, green is the right answer and red is where yours differed.
      </p>
    </section>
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
  sticky,
}: {
  sticky: boolean;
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
      className={`z-10 mt-3 pt-1 ${sticky ? "lg:sticky lg:bottom-0" : ""}`}
    >
      <div className="flex items-center gap-1.5 rounded-[22px] bg-white p-1.5 shadow-[0_0_0_1px_rgba(18,18,18,0.06),0_8px_24px_-12px_rgba(18,18,18,0.2)]">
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
