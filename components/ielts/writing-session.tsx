"use client";

import { useAuthUid } from "@/hooks/use-auth-uid";
import {
  clearDraft,
  latestAttempts,
  loadDraft,
  loadIeltsAttempts,
  newIeltsAttemptId,
  saveDraft,
  saveIeltsAttempt,
  type IeltsAttempt,
} from "@/lib/ielts/attempts";
import {
  countEssayWords,
  CRITERIA,
  criterionName,
  descriptor,
  RATING_BANDS,
  taskBand,
  writingBand,
  type WritingCriterion,
} from "@/lib/ielts/writing";
import { volumeInfo } from "@/data/ielts/volumes";
import type { PublicIeltsTest } from "@/types/ielts";
import { HUES, MpSegmented } from "components/mp/kit";
import "components/mp/mp.css";
import { ArrowLeft, Clock3, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatBand, formatClock, MODULE_META } from "./module-meta";
import { PaperIntro, shortDate, usePaperClock } from "./paper-intro";
import { Blocks } from "./rich-text";

type Phase = "loading" | "ready" | "active" | "done";
type Ratings = Record<string, Partial<Record<WritingCriterion, number>>>;

/** Runs a writing test: both tasks, one clock, then a self-assessed band. */
export function WritingSession({
  test,
  backHref,
}: {
  test: PublicIeltsTest;
  backHref: string;
}) {
  const { uid, ready } = useAuthUid();
  const hue = MODULE_META.writing.hue;
  const book = volumeInfo(test.volume);
  const fullSec = test.durationMin * 60;

  const [phase, setPhase] = useState<Phase>("loading");
  const [essays, setEssays] = useState<Record<string, string>>({});
  const [startedAt, setStartedAt] = useState(0);
  const [clockFrom, setClockFrom] = useState(0);
  const [draftLeft, setDraftLeft] = useState<number | null>(null);
  const [last, setLast] = useState<IeltsAttempt | null>(null);
  const [attempt, setAttempt] = useState<IeltsAttempt | null>(null);
  const [taskId, setTaskId] = useState(test.sections[0]?.id ?? "");
  const [confirming, setConfirming] = useState(false);
  const autoSubmitted = useRef(false);
  const topRef = useRef<HTMLDivElement>(null);
  const elapsed = usePaperClock(phase === "active", clockFrom);
  const elapsedRef = useRef(0);
  elapsedRef.current = elapsed;

  useEffect(() => {
    if (!ready) return;
    const draft = loadDraft(test.id, uid);
    setEssays(draft?.essays ?? {});
    setStartedAt(draft?.startedAt ?? 0);
    setClockFrom(draft?.elapsedSec ?? 0);
    setDraftLeft(draft ? Math.max(0, fullSec - (draft.elapsedSec ?? 0)) : null);
    setLast(latestAttempts(loadIeltsAttempts(uid)).get(test.id) ?? null);
    setPhase("ready");
  }, [ready, uid, test.id, fullSec]);

  const persist = useCallback(
    (next: Record<string, string>, start: number) =>
      saveDraft(
        {
          testId: test.id,
          startedAt: start,
          elapsedSec: elapsedRef.current,
          responses: {},
          essays: next,
        },
        uid,
      ),
    [test.id, uid],
  );

  useEffect(() => {
    if (phase === "active" && startedAt) persist(essays, startedAt);
    // Only the clock moving should trigger this save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed]);

  const write = (id: string, text: string) => {
    setEssays((prev) => {
      const next = { ...prev, [id]: text };
      persist(next, startedAt);
      return next;
    });
    setConfirming(false);
  };

  const begin = (fresh: boolean) => {
    const start = fresh || !startedAt ? Date.now() : startedAt;
    const from = fresh ? 0 : clockFrom;
    const text = fresh ? {} : essays;
    if (fresh) clearDraft(test.id, uid);
    elapsedRef.current = from;
    saveDraft(
      { testId: test.id, startedAt: start, elapsedSec: from, responses: {}, essays: text },
      uid,
    );
    setEssays(text);
    setStartedAt(start);
    setClockFrom(from);
    setAttempt(null);
    setTaskId(test.sections[0]?.id ?? "");
    setConfirming(false);
    autoSubmitted.current = false;
    setPhase("active");
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const left = Math.max(0, fullSec - elapsed);
  const short = test.sections.filter(
    (s) => countEssayWords(essays[s.id] ?? "") < (s.task?.minWords ?? 0),
  );

  const finish = useCallback(() => {
    const a: IeltsAttempt = {
      id: newIeltsAttemptId(),
      testId: test.id,
      module: "writing",
      volume: test.volume,
      testNo: test.testNo,
      title: test.title,
      date: new Date().toISOString(),
      durationSec: Math.min(fullSec, elapsedRef.current),
      responses: {},
      essays,
      ratings: {},
    };
    saveIeltsAttempt(a, uid);
    clearDraft(test.id, uid);
    setDraftLeft(null);
    setAttempt(a);
    setLast(a);
    setPhase("done");
    topRef.current?.scrollIntoView({ block: "start" });
  }, [essays, test, uid, fullSec]);

  useEffect(() => {
    if (phase === "active" && left === 0 && !autoSubmitted.current) {
      autoSubmitted.current = true;
      finish();
    }
  }, [phase, left, finish]);

  const openLast = () => {
    if (!last) return;
    setEssays(last.essays ?? {});
    setAttempt(last);
    setTaskId(test.sections[0]?.id ?? "");
    setPhase("done");
  };

  /** Save a rating onto the attempt, with the band it now adds up to. */
  const rate = (sectionId: string, c: WritingCriterion, band: number) => {
    if (!attempt) return;
    const ratings: Ratings = {
      ...attempt.ratings,
      [sectionId]: { ...attempt.ratings?.[sectionId], [c]: band },
    };
    const total = overallBand(test, ratings);
    const next: IeltsAttempt = {
      ...attempt,
      ratings,
      band: total ?? undefined,
      bandBasis: total === null ? undefined : "self",
    };
    if (total === null) delete next.band;
    saveIeltsAttempt(next, uid);
    setAttempt(next);
    setLast(next);
  };

  const section = test.sections.find((s) => s.id === taskId) ?? test.sections[0];
  const task = section?.task;
  const words = countEssayWords(essays[section?.id ?? ""] ?? "");
  const timerTone =
    left <= 60 ? "#c02626" : left <= 300 ? HUES.orange.d : "var(--mp-ink)";

  return (
    <div ref={topRef} className="mp -mt-2 scroll-mt-20 font-sans antialiased">
      {/* Sticky offsets count from the app shell's content edge. */}
      <div className="sticky top-2 z-20 mb-6">
        <div className="flex items-center gap-3 rounded-full bg-white/85 p-2 shadow-[0_0_0_1px_rgba(18,18,18,0.06),0_8px_24px_-12px_rgba(18,18,18,0.18)] backdrop-blur-xl">
          <Link
            href={backHref}
            aria-label="Leave the test"
            className="mp-press grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--mp-muted)] [@media(hover:hover)]:hover:bg-[var(--mp-panel)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold leading-tight">{test.title}</p>
            <p className="truncate text-[12px] text-[var(--mp-muted)]">
              <span style={{ color: HUES[hue].d }}>Writing</span>, {book.title}, Test{" "}
              {test.testNo}
            </p>
          </div>
          {phase === "done" ? (
            <button
              type="button"
              onClick={() => begin(true)}
              className="mp-btn mp-btn--soft mp-btn--sm mp-press"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Write again
            </button>
          ) : phase === "active" ? (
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
                onClick={() => (short.length && !confirming ? setConfirming(true) : finish())}
                className="mp-btn mp-btn--ink mp-btn--sm mp-press whitespace-nowrap"
              >
                {confirming ? "Finish anyway" : "Finish"}
              </button>
            </>
          ) : null}
        </div>
        {confirming && phase === "active" && (
          <p
            role="status"
            className="mt-2 rounded-2xl bg-[var(--mp-panel)] px-4 py-2.5 text-[13px] text-[var(--mp-ink-2)]"
          >
            {short.map((s) => s.label).join(" and ")} {short.length > 1 ? "are" : "is"} under
            the minimum word count. Examiners mark short answers down for Task Achievement
            and Task Response.
          </p>
        )}
      </div>

      {phase === "loading" || phase === "ready" ? (
        <div aria-busy={phase === "loading"}>
          <PaperIntro
            module="writing"
            heading={`${book.title}, Test ${test.testNo}`}
            lede={`Two tasks in ${test.durationMin} minutes. Write both under one clock, as on test day, then rate your own work against the band descriptors.`}
            rows={test.sections.map((s) => ({
              label: s.label.replace("Writing ", ""),
              title: s.task?.kind === "task1" ? "Describe the data" : "Write an essay",
              detail: `${s.task?.minWords ?? 0}+ words, about ${s.task?.suggestedMinutes ?? 0} min`,
            }))}
            draftLeftSec={draftLeft}
            onStart={() => begin(false)}
            onStartOver={() => begin(true)}
            last={
              last
                ? {
                    summary: `${shortDate(last.date)}: ${
                      typeof last.band === "number"
                        ? `self-assessed band ${formatBand(last.band)}`
                        : "not rated yet"
                    }`,
                    onReview: openLast,
                  }
                : null
            }
            notes={[
              "Your essays save as you type. Leave whenever you need to: the clock pauses until you come back.",
              "Spell-check is off, as in the computer-delivered test.",
              "Writing is not marked automatically. You rate each task on the four official criteria, and Task 2 counts twice.",
            ]}
          />
        </div>
      ) : !section || !task ? null : (
        <>
          {phase === "done" && attempt && (
            <SelfAssessment test={test} essays={essays} attempt={attempt} onRate={rate} />
          )}

          <div className="mb-6">
            <MpSegmented
              label="Task"
              value={section.id}
              onChange={setTaskId}
              options={test.sections.map((s) => ({ value: s.id, label: s.label }))}
            />
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
            <article className="lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100dvh-11rem)] lg:self-start lg:overflow-y-auto lg:pr-2">
              <p className="mp-eyebrow" style={{ color: HUES[hue].d }}>
                {section.label}
              </p>
              <p className="mt-1.5 text-[13px] text-[var(--mp-muted)]">
                About {task.suggestedMinutes} minutes, at least {task.minWords} words
              </p>
              <Blocks
                blocks={task.prompt}
                className="mt-5 text-[16px] leading-[1.7] text-[var(--mp-ink-2)]"
              />
            </article>

            <div className="min-w-0">
              <label htmlFor={`essay-${section.id}`} className="sr-only">
                Your answer to {section.label}
              </label>
              <textarea
                id={`essay-${section.id}`}
                value={essays[section.id] ?? ""}
                onChange={(e) => write(section.id, e.target.value)}
                readOnly={phase !== "active"}
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="sentences"
                placeholder={phase === "active" ? "Write your answer here." : "Nothing written for this task."}
                className="min-h-[55vh] w-full resize-y rounded-[22px] bg-[var(--mp-panel)] px-5 py-4 text-[16px] leading-[1.75] text-[var(--mp-ink)] outline-none transition-shadow placeholder:text-[var(--mp-muted)] focus:bg-white focus:ring-2 focus:ring-[var(--mp-blue)]"
              />
              <div className="mt-2 flex items-center justify-between gap-4 px-1 text-[13px] tabular-nums">
                <span className="text-[var(--mp-muted)]">
                  {phase === "active" ? "Spell-check is off, as in the real test." : "Read-only. Write again to start fresh."}
                </span>
                <span
                  className="shrink-0 font-semibold"
                  style={{ color: words >= task.minWords ? HUES.green.d : "var(--mp-muted)" }}
                  aria-live="polite"
                >
                  {words} of {task.minWords} words
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function overallBand(test: PublicIeltsTest, ratings: Ratings): number | null {
  const t1 = test.sections.find((s) => s.task?.kind === "task1");
  const t2 = test.sections.find((s) => s.task?.kind === "task2");
  if (!t1 || !t2) return null;
  return writingBand(taskBand(ratings[t1.id]), taskBand(ratings[t2.id]));
}

/**
 * The student marks their own essays the way an examiner does: one band
 * per criterion, the four averaged (rounded down to a half band) per task,
 * and Task 2 weighted twice for the Writing band.
 */
function SelfAssessment({
  test,
  essays,
  attempt,
  onRate,
}: {
  test: PublicIeltsTest;
  essays: Record<string, string>;
  attempt: IeltsAttempt;
  onRate: (sectionId: string, c: WritingCriterion, band: number) => void;
}) {
  const ratings: Ratings = attempt.ratings ?? {};
  const band = overallBand(test, ratings);
  const hue = HUES[MODULE_META.writing.hue];
  const rated = test.sections.reduce(
    (n, s) => n + CRITERIA.filter((c) => typeof ratings[s.id]?.[c] === "number").length,
    0,
  );
  const needed = test.sections.length * CRITERIA.length;

  return (
    <section aria-label="Rate your writing" className="mp-card mb-8 !p-5 md:!p-7">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div className="min-w-0">
          <p className="text-[14px] font-semibold" style={{ color: hue.d }}>
            Writing band, self-assessed
          </p>
          <p className="mp-num mt-0.5 text-[48px] leading-none tracking-[-0.04em]">
            {band === null ? "–" : formatBand(band)}
          </p>
        </div>
        <p className="max-w-[44ch] text-[14px] leading-snug text-[var(--mp-muted)]">
          {band === null
            ? `Rate all ${needed} criteria to see your band. ${rated} of ${needed} done.`
            : "Each task is the average of its four criteria, rounded down to a half band. Task 2 counts twice."}
        </p>
      </div>
      <p className="mt-4 max-w-[68ch] text-[14px] leading-relaxed text-[var(--mp-ink-2)]">
        Read your essay against each description and pick the band that fits it
        best. When you are between two, choose the lower one: examiners are
        strict, and an honest band is the useful one.
      </p>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        {test.sections.map((s) => {
          if (!s.task) return null;
          const kind = s.task.kind;
          const words = countEssayWords(essays[s.id] ?? "");
          const under = words < s.task.minWords;
          const tb = taskBand(ratings[s.id]);
          return (
            <div key={s.id} className="mp-inset px-4 py-4 sm:px-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="mp-h3">{s.label}</h2>
                <p className="text-[14px] font-semibold tabular-nums">
                  {tb === null ? "Not rated" : `Band ${formatBand(tb)}`}
                </p>
              </div>
              <p
                className="mt-0.5 text-[13px] tabular-nums"
                style={{ color: under ? "#c02626" : "var(--mp-muted)" }}
              >
                {words} words{under ? `, under the ${s.task.minWords}-word minimum: rate ${kind === "task1" ? "Task Achievement" : "Task Response"} down` : ""}
              </p>
              <div className="mt-4 space-y-5">
                {CRITERIA.map((c) => (
                  <CriterionPicker
                    key={c}
                    name={criterionName(c, kind)}
                    value={ratings[s.id]?.[c]}
                    describe={(b) => descriptor(c, kind, b)}
                    onPick={(b) => onRate(s.id, c, b)}
                    hue={hue}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function CriterionPicker({
  name,
  value,
  describe,
  onPick,
  hue,
}: {
  name: string;
  value?: number;
  describe: (band: number) => string | undefined;
  onPick: (band: number) => void;
  hue: { c: string; t: string; d: string };
}) {
  // Hover or focus previews a band's description before it is picked.
  const [preview, setPreview] = useState<number | null>(null);
  const shown = preview ?? value ?? null;
  return (
    <fieldset>
      <legend className="text-[14px] font-semibold">{name}</legend>
      <div className="mt-2 flex flex-wrap gap-1.5" onMouseLeave={() => setPreview(null)}>
        {RATING_BANDS.map((b) => {
          const on = value === b;
          return (
            <label
              key={b}
              onMouseEnter={() => setPreview(b)}
              className="mp-press grid h-9 w-11 cursor-pointer place-items-center rounded-full text-[14px] font-semibold tabular-nums ring-1 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--mp-blue)]"
              style={
                on
                  ? { background: hue.c, color: "#fff", boxShadow: `inset 0 0 0 1px ${hue.c}` }
                  : { background: "#fff", color: "var(--mp-ink-2)", boxShadow: "inset 0 0 0 1px var(--mp-line)" }
              }
            >
              <input
                type="radio"
                className="sr-only"
                name={name}
                checked={on}
                onChange={() => onPick(b)}
                onFocus={() => setPreview(b)}
                onBlur={() => setPreview(null)}
              />
              {b}
            </label>
          );
        })}
      </div>
      <p className="mt-2 min-h-[2.6em] text-[13.5px] leading-snug text-[var(--mp-muted)]">
        {shown === null ? (
          "Pick a band. Hover or tab through to read each description."
        ) : (
          <>
            <span className="font-semibold text-[var(--mp-ink-2)]">Band {shown}:</span>{" "}
            {describe(shown)}
          </>
        )}
      </p>
    </fieldset>
  );
}
