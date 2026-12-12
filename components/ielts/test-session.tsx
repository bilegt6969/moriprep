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
import { HUES, MpBar, MpRing, MpSegmented } from "components/mp/kit";
import { volumeInfo } from "@/data/ielts/volumes";
import { useReducedMotion } from "hooks/use-reduced-motion";
import "components/mp/mp.css";
import "./ielts.css";
import { ArrowLeft, ArrowRight, Check, Clock3, Highlighter, RotateCcw } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ListeningPlayer } from "./listening-player";
import { RoundButton, SessionShell } from "./session-shell";
import { formatBand, formatClock, MODULE_META, prettyTitle } from "./module-meta";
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

  const isReading = test.module === "reading";
  const inPaper = phase === "active" || phase === "submitting" || phase === "review";
  const isLast = sectionIdx === test.sections.length - 1;
  const nums = sectionNums(sectionIdx);
  const hue = HUES[meta.hue];

  // One segment per question, grouped by section; the open section stands taller.
  const progress = inPaper ? (
    <ol aria-label="Questions" className="flex gap-2">
      {test.sections.map((s, si) => (
        <li key={s.id} style={{ flexGrow: sectionNums(si).length, flexBasis: 0 }}>
          <ol aria-label={s.label} className="flex gap-[3px]">
            {sectionNums(si).map((n) => {
              const r = review?.[String(n)];
              const done = (responses[String(n)] ?? "").trim() !== "";
              return (
                <li key={n} className="flex-1">
                  <button
                    type="button"
                    onClick={() => goTo(n)}
                    aria-label={`Question ${n}${r ? (r.correct ? ", correct" : ", incorrect") : done ? ", answered" : ""}`}
                    className="group block w-full py-1.5 outline-none"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-[background-color,transform] duration-200 group-focus-visible:ring-2 group-focus-visible:ring-[var(--mp-ink)] ${si === sectionIdx ? "scale-y-[1.6]" : ""}`}
                      style={{
                        background: r
                          ? r.correct
                            ? HUES.green.c
                            : HUES.orange.c
                          : done
                            ? hue.c
                            : "rgba(18,18,18,0.1)",
                      }}
                    />
                  </button>
                </li>
              );
            })}
          </ol>
        </li>
      ))}
    </ol>
  ) : null;

  const chips =
    phase === "review" && result ? (
      <span
        className="mp-chip tabular-nums"
        style={{ background: HUES.green.t, color: HUES.green.d }}
        aria-label={`${result.score} of ${result.total} correct`}
      >
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
        <span>
          {result.score}/{result.total}
          {result.band !== null ? <span className="hidden sm:inline">, band {formatBand(result.band)}</span> : null}
        </span>
      </span>
    ) : inPaper ? (
      <>
        <span
          className="mp-chip tabular-nums"
          style={
            left <= 300
              ? { background: HUES.orange.t, color: HUES.orange.d }
              : { background: "var(--mp-panel)", color: "var(--mp-muted)" }
          }
          role="timer"
          aria-label={`${Math.ceil(left / 60)} minutes left`}
        >
          <Clock3 className="h-3.5 w-3.5" />
          {formatClock(left)}
        </span>
        <span
          className="mp-chip hidden tabular-nums sm:inline-flex"
          style={{ background: hue.t, color: hue.d }}
          aria-label={`${answered} of ${questions.length} answered`}
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
          {answered}/{questions.length}
        </span>
      </>
    ) : null;

  const footer = inPaper ? (
    <>
      <RoundButton
        label={`Previous ${isReading ? "passage" : "part"}`}
        onClick={() => pickSection(sectionIdx - 1)}
        disabled={sectionIdx === 0}
      >
        <ArrowLeft className="h-4 w-4" />
      </RoundButton>
      <p className="hidden min-w-0 flex-1 truncate text-[13px] text-[var(--mp-muted)] sm:block">
        {phase === "review"
          ? "Green is the right answer, orange is where yours differed."
          : confirming
            ? `${questions.length - answered} questions are still blank. Submit again to hand it in.`
            : `Questions ${nums[0]}–${nums.at(-1)}: ${doneIn(sectionIdx)} of ${nums.length} answered.`}
      </p>
      <span className="flex-1 sm:hidden" />
      {!isLast && (
        <RoundButton
          label={`Next ${isReading ? "passage" : "part"}`}
          onClick={() => pickSection(sectionIdx + 1)}
        >
          <ArrowRight className="h-4 w-4" />
        </RoundButton>
      )}
      {phase === "review" ? (
        <button type="button" onClick={retake} className="mp-btn mp-btn--ink mp-press min-w-[150px]">
          <RotateCcw className="h-4 w-4" /> Take it again
        </button>
      ) : (
        <button
          type="button"
          onClick={onSubmitClick}
          disabled={phase !== "active"}
          className="mp-btn mp-btn--ink mp-press min-w-[150px] whitespace-nowrap"
        >
          {phase === "submitting"
            ? "Marking…"
            : confirming
              ? `Submit, ${questions.length - answered} blank`
              : "Submit"}
        </button>
      )}
    </>
  ) : null;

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

  const readingTools = (
    <div className="flex items-center gap-1.5">
      <div role="group" aria-label="Text size" className="flex items-center rounded-full bg-[var(--mp-panel)] p-0.5">
        {[0, 1, 2].map((size) => (
          <button
            key={size}
            type="button"
            aria-label={["Small text", "Medium text", "Large text"][size]}
            aria-pressed={textSize === size}
            onClick={() => setTextSize(size)}
            className={`grid h-8 w-8 place-items-center rounded-full font-semibold transition-[background-color,color,box-shadow] duration-150 ${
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
        className={`mp-chip mp-press !h-9 !px-3.5 font-semibold transition-colors ${
          marking ? "bg-[var(--mp-ink)] text-white" : "bg-[var(--mp-panel)] text-[var(--mp-ink)]"
        }`}
      >
        <Highlighter className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Highlight</span>
      </button>
    </div>
  );

  return (
    <SessionShell
      backHref={backHref}
      title={`${book.title}, Test ${test.testNo}`}
      where={inPaper ? `${section.label} of ${test.sections.length}` : undefined}
      chips={chips}
      progress={progress}
      footer={footer}
      fill={isReading && phase !== "review" && inPaper}
    >
      <div ref={topRef} className="scroll-mt-24" />
      {!inPaper ? (
        <div aria-busy={phase === "loading"}>
          <PaperIntro
            module={test.module}
            heading={`${book.title}, Test ${test.testNo}`}
            lede={
              isReading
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
                ? `Marked the moment you submit, with the band from the official ${isReading ? "Academic Reading" : "Listening"} table.`
                : "Marked the moment you submit. This is a short set, so you get a score rather than a band.",
            ]}
          />
        </div>
      ) : (
        <>
          {error && (
            <p
              role="alert"
              className="mb-4 rounded-2xl px-4 py-3 text-[14px] font-medium"
              style={{ background: HUES.orange.t, color: HUES.orange.d }}
            >
              {error}
            </p>
          )}
          {result && <ResultCard result={result} test={test} />}

          {/* Where you are, and the tools for this part of the paper. */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="mp-chip shrink-0 font-semibold" style={{ background: hue.t, color: hue.d }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: hue.c }} />
                {section.label}
              </span>
              {section.title && (
                <span className="truncate text-[14px] text-[var(--mp-muted)]">{prettyTitle(section.title)}</span>
              )}
            </div>
            {isReading && (
              <div className="flex items-center gap-2">
                <div className="lg:hidden">
                  <MpSegmented
                    label="Show"
                    value={pane}
                    onChange={(v) => {
                      setPane(v);
                      topRef.current?.scrollIntoView({ block: "start" });
                    }}
                    options={[
                      { value: "passage", label: "Passage" },
                      { value: "questions", label: "Questions" },
                    ]}
                  />
                </div>
                <div className={pane === "passage" ? "" : "hidden lg:block"}>{readingTools}</div>
              </div>
            )}
          </div>

          {isReading ? (
            <div
              className={`grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] ${
                phase === "review" ? "lg:h-[78dvh]" : "min-h-0 flex-1"
              }`}
            >
              <article
                className={`${pane === "passage" ? "block" : "hidden"} min-h-0 overflow-hidden rounded-[28px] bg-white shadow-[0_0_0_1px_var(--mp-line)] lg:block`}
              >
                <div
                  ref={passageRef}
                  onMouseUp={onPassageMouseUp}
                  onClick={onPassageClick}
                  data-marking={marking || undefined}
                  className="ielts-passage h-full px-5 py-7 md:px-10 md:py-9 lg:overflow-y-auto lg:overscroll-contain"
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
                  <div className="mx-auto max-w-[66ch] lg:hidden">
                    <button
                      type="button"
                      onClick={() => {
                        setPane("questions");
                        topRef.current?.scrollIntoView({ block: "start" });
                      }}
                      className="mp-btn mp-btn--soft mp-press mt-10"
                    >
                      Answer questions {nums[0]}–{nums.at(-1)}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
              <div
                ref={questionsRef}
                className={`${pane === "questions" ? "block" : "hidden"} min-h-0 min-w-0 rounded-[28px] bg-[var(--mp-panel)] p-2 md:p-3 lg:block lg:overflow-y-auto lg:overscroll-contain`}
              >
                {groups}
              </div>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-[760px]">
              {section.audio && (
                <ListeningPlayer
                  key={`${section.id}-${sitting}`}
                  audio={section.audio}
                  revealTranscript={phase === "review"}
                />
              )}
              <div className="mt-4 rounded-[28px] bg-[var(--mp-panel)] p-2 md:p-3">{groups}</div>
            </div>
          )}
        </>
      )}
    </SessionShell>
  );
}

function ResultCard({
  result,
  test,
}: {
  result: GradeResult;
  test: PublicIeltsTest;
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
    <section aria-label="Your result" className="mp-card mb-6 !p-5 md:!p-7">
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
    </section>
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
