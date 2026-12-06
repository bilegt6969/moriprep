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
import { HUES, MpRing, MpSegmented } from "components/mp/kit";
import "components/mp/mp.css";
import { ArrowLeft, Clock3, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ListeningPlayer } from "./listening-player";
import { formatBand, formatClock, MODULE_META } from "./module-meta";
import { QuestionGroupView } from "./question-group";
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
  const topRef = useRef<HTMLDivElement>(null);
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
    autoSubmitted.current = false;
    setPhase("active");
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const goTo = (n: number) => {
    const idx = test.sections.findIndex((s) =>
      s.groups.some((g) => g.questions.some((q) => q.n === n)),
    );
    if (idx >= 0) setSectionIdx(idx);
    // Wait a frame for the section to render before scrolling.
    requestAnimationFrame(() => {
      const el = document.getElementById(`q-${n}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el
        ?.querySelector<HTMLElement>("input, select")
        ?.focus({ preventScroll: true });
    });
  };

  const section = test.sections[sectionIdx];
  const review = phase === "review" && result ? result.results : null;
  const timerTone =
    left <= 60 ? "#c02626" : left <= 300 ? HUES.orange.d : "var(--mp-ink)";

  return (
    <div ref={topRef} className="mp -mt-2 scroll-mt-20 font-sans antialiased">
      {/* Top bar */}
      {/* Sticky offsets count from the app shell's content edge (its pt-16 is already applied). */}
      <div className="sticky top-2 z-20 mb-6">
        <div className="flex items-center gap-3 rounded-full bg-white/85 py-2 pl-2 pr-2 shadow-[0_0_0_1px_rgba(18,18,18,0.06),0_8px_24px_-12px_rgba(18,18,18,0.18)] backdrop-blur-xl">
          <Link
            href={backHref}
            aria-label="Leave the test"
            className="mp-press grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--mp-muted)] [@media(hover:hover)]:hover:bg-[var(--mp-panel)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold leading-tight">
              {test.title}
            </p>
            <p className="truncate text-[12px] text-[var(--mp-muted)]">
              <span style={{ color: HUES[meta.hue].d }}>{meta.label}</span> ·
              Volume {test.volume} · Test {test.testNo}
            </p>
          </div>

          {phase === "review" && result ? (
            <>
              <span className="hidden text-[13px] font-semibold tabular-nums sm:inline">
                {result.score}/{result.total}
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
                    ? `Submit, ${questions.length - answered} unanswered`
                    : "Submit"}
              </button>
            </>
          )}
        </div>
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

        {test.sections.length > 1 && (
          <div className="mb-6">
            <MpSegmented
              label="Section"
              value={section.id}
              onChange={(id) =>
                setSectionIdx(test.sections.findIndex((s) => s.id === id))
              }
              options={test.sections.map((s) => ({
                value: s.id,
                label: s.label,
              }))}
            />
          </div>
        )}

        {test.module === "reading" ? (
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
            <article className="lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100dvh-15rem)] lg:self-start lg:overflow-y-auto lg:pr-3">
              <p className="mp-eyebrow" style={{ color: HUES[meta.hue].c }}>
                {section.label}
              </p>
              {section.title && (
                <h1 className="mp-h2 mt-1.5">{section.title}</h1>
              )}
              <Blocks
                blocks={section.body ?? []}
                className="mt-5 text-[16px] leading-[1.75] text-[var(--mp-ink-2)]"
              />
            </article>
            <div className="min-w-0 divide-y divide-[var(--mp-line)]">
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
          </div>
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
            <div className="mt-8 divide-y divide-[var(--mp-line)]">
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
          </div>
        )}

        <QuestionNav
          questions={questions.map((q) => q.n)}
          responses={responses}
          review={review}
          onPick={goTo}
          answered={answered}
        />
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
    <div className="mp-card mb-8 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
      <MpRing
        value={result.total ? result.score / result.total : 0}
        hue={hue}
        size={112}
        stroke={10}
      >
        <div className="text-center">
          <p className="mp-num text-[28px] leading-none">{result.score}</p>
          <p className="mt-1 text-[12px] font-medium text-[var(--mp-muted)]">
            of {result.total}
          </p>
        </div>
      </MpRing>
      <div className="min-w-0">
        <p className="mp-eyebrow" style={{ color: HUES[hue].c }}>
          {result.bandScaled ? "Estimated band" : "Band score"}
        </p>
        <p className="mp-display !text-[56px]">{formatBand(result.band)}</p>
        <p className="mt-2 max-w-[44ch] text-[14px] text-[var(--mp-muted)]">
          {result.bandScaled
            ? `Scaled from ${result.total} questions to the 40-question band table, so treat it as a rough guide.`
            : "From the published raw-score table."}{" "}
          Review each question below.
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
  answered,
}: {
  questions: number[];
  responses: IeltsResponses;
  review: GradeResult["results"] | null;
  onPick: (n: number) => void;
  answered: number;
}) {
  return (
    <nav aria-label="Questions" className="sticky bottom-0 z-10 mt-12">
      <div className="flex items-center gap-3 rounded-[22px] bg-white/85 p-2 shadow-[0_0_0_1px_rgba(18,18,18,0.06),0_8px_24px_-12px_rgba(18,18,18,0.18)] backdrop-blur-xl">
        <p className="hidden shrink-0 pl-2 text-[12px] font-medium tabular-nums text-[var(--mp-muted)] sm:block">
          {answered}/{questions.length}
        </p>
        <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
          {questions.map((n) => {
            const r = review?.[String(n)];
            const done = (responses[String(n)] ?? "").trim() !== "";
            const tone = r
              ? r.correct
                ? "bg-[var(--mp-green-t)] text-[#17864b]"
                : "bg-[#fdecec] text-[#c02626]"
              : done
                ? "bg-[var(--mp-ink)] text-white"
                : "text-[var(--mp-ink-2)] ring-1 ring-inset ring-[var(--mp-line)]";
            return (
              <button
                key={n}
                type="button"
                onClick={() => onPick(n)}
                aria-label={`Question ${n}${r ? (r.correct ? ", correct" : ", incorrect") : done ? ", answered" : ""}`}
                className={`mp-press grid h-8 min-w-8 shrink-0 place-items-center rounded-lg px-1 text-[12px] font-semibold tabular-nums transition-colors ${tone}`}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
