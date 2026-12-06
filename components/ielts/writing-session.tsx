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
import { countEssayWords, SELF_CHECK } from "@/lib/ielts/writing";
import type { PublicIeltsTest } from "@/types/ielts";
import { HUES, MpSegmented } from "components/mp/kit";
import "components/mp/mp.css";
import { ArrowLeft, Check, Clock3, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatClock, MODULE_META } from "./module-meta";
import { Blocks } from "./rich-text";

type Phase = "loading" | "active" | "done";

/** Runs a writing test: both tasks, one timer, essays saved as you type. */
export function WritingSession({
  test,
  backHref,
}: {
  test: PublicIeltsTest;
  backHref: string;
}) {
  const { uid, ready } = useAuthUid();
  const hue = MODULE_META.writing.hue;
  const [phase, setPhase] = useState<Phase>("loading");
  const [essays, setEssays] = useState<Record<string, string>>({});
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [taskId, setTaskId] = useState(test.sections[0]?.id ?? "");
  const [confirming, setConfirming] = useState(false);
  const autoSubmitted = useRef(false);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ready) return;
    const draft = loadDraft(test.id, uid);
    const start = draft?.startedAt ?? Date.now();
    setEssays(draft?.essays ?? {});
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

  const write = (id: string, text: string) => {
    setEssays((prev) => {
      const next = { ...prev, [id]: text };
      saveDraft(
        { testId: test.id, startedAt, responses: {}, essays: next },
        uid,
      );
      return next;
    });
    setConfirming(false);
  };

  const left = startedAt
    ? secondsLeft(startedAt, test.durationMin, now)
    : test.durationMin * 60;
  const short = test.sections.filter(
    (s) => countEssayWords(essays[s.id] ?? "") < (s.task?.minWords ?? 0),
  );

  const finish = useCallback(() => {
    saveIeltsAttempt(
      {
        id: newIeltsAttemptId(),
        testId: test.id,
        module: "writing",
        volume: test.volume,
        testNo: test.testNo,
        title: test.title,
        date: new Date().toISOString(),
        durationSec: Math.min(
          test.durationMin * 60,
          Math.round((Date.now() - startedAt) / 1000),
        ),
        responses: {},
        essays,
      },
      uid,
    );
    clearDraft(test.id, uid);
    setPhase("done");
    topRef.current?.scrollIntoView({ block: "start" });
  }, [essays, startedAt, test, uid]);

  useEffect(() => {
    if (
      phase === "active" &&
      startedAt &&
      left === 0 &&
      !autoSubmitted.current
    ) {
      autoSubmitted.current = true;
      finish();
    }
  }, [phase, startedAt, left, finish]);

  const retake = () => {
    clearDraft(test.id, uid);
    const start = Date.now();
    saveDraft(
      { testId: test.id, startedAt: start, responses: {}, essays: {} },
      uid,
    );
    setEssays({});
    setStartedAt(start);
    setNow(start);
    setTaskId(test.sections[0]?.id ?? "");
    autoSubmitted.current = false;
    setPhase("active");
  };

  const section =
    test.sections.find((s) => s.id === taskId) ?? test.sections[0];
  const task = section?.task;
  const words = countEssayWords(essays[section?.id ?? ""] ?? "");
  const timerTone =
    left <= 60 ? "#c02626" : left <= 300 ? HUES.orange.d : "var(--mp-ink)";

  return (
    <div ref={topRef} className="mp -mt-2 scroll-mt-20 font-sans antialiased">
      {/* Sticky offsets count from the app shell's content edge (its pt-16 is already applied). */}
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
            <p className="truncate text-[14px] font-semibold leading-tight">
              {test.title}
            </p>
            <p className="truncate text-[12px] text-[var(--mp-muted)]">
              <span style={{ color: HUES[hue].d }}>Writing</span> · Volume{" "}
              {test.volume} · Test {test.testNo}
            </p>
          </div>
          {phase === "done" ? (
            <button
              type="button"
              onClick={retake}
              className="mp-btn mp-btn--soft mp-btn--sm mp-press"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Write again
            </button>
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
                disabled={phase !== "active"}
                onClick={() =>
                  short.length && !confirming ? setConfirming(true) : finish()
                }
                className="mp-btn mp-btn--ink mp-btn--sm mp-press whitespace-nowrap"
              >
                {confirming ? "Finish anyway" : "Finish"}
              </button>
            </>
          )}
        </div>
        {confirming && (
          <p
            role="status"
            className="mt-2 rounded-2xl bg-[var(--mp-panel)] px-4 py-2.5 text-[13px] text-[var(--mp-ink-2)]"
          >
            {short.map((s) => s.label).join(" and ")}{" "}
            {short.length > 1 ? "are" : "is"} under the minimum word count.
            Short answers lose marks for Task Achievement.
          </p>
        )}
      </div>

      {!section || !task ? null : (
        <>
          {phase === "done" && <WritingReview test={test} essays={essays} />}

          <div className="mb-6">
            <MpSegmented
              label="Task"
              value={section.id}
              onChange={setTaskId}
              options={test.sections.map((s) => ({
                value: s.id,
                label: s.label,
              }))}
            />
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
            <article className="lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100dvh-11rem)] lg:self-start lg:overflow-y-auto lg:pr-2">
              <p className="mp-eyebrow" style={{ color: HUES[hue].c }}>
                {section.label}
              </p>
              <p className="mt-1.5 text-[13px] text-[var(--mp-muted)]">
                About {task.suggestedMinutes} minutes · at least {task.minWords}{" "}
                words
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
                placeholder="Write your answer here."
                className="min-h-[55vh] w-full resize-y rounded-[22px] bg-[var(--mp-panel)] px-5 py-4 text-[16px] leading-[1.75] text-[var(--mp-ink)] outline-none transition-shadow placeholder:text-[var(--mp-faint)] focus:bg-white focus:ring-2 focus:ring-[var(--mp-blue)]"
              />
              <div className="mt-2 flex items-center justify-between px-1 text-[13px] tabular-nums">
                <span className="text-[var(--mp-muted)]">
                  Spell-check is off, as in the computer-delivered test.
                </span>
                <span
                  className="font-semibold"
                  style={{
                    color:
                      words >= task.minWords ? HUES.green.d : "var(--mp-muted)",
                  }}
                  aria-live="polite"
                >
                  {words} / {task.minWords} words
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function WritingReview({
  test,
  essays,
}: {
  test: PublicIeltsTest;
  essays: Record<string, string>;
}) {
  return (
    <div className="mp-card mb-8">
      <p className="mp-h3">Saved. Now check your own work.</p>
      <p className="mt-1 max-w-[60ch] text-[14px] text-[var(--mp-muted)]">
        Writing isn&apos;t marked automatically. Go through each list, then
        rewrite the weakest paragraph.
      </p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {test.sections.map((s) => {
          if (!s.task) return null;
          const words = countEssayWords(essays[s.id] ?? "");
          const enough = words >= s.task.minWords;
          return (
            <div
              key={s.id}
              className="rounded-2xl bg-white px-4 py-3.5 ring-1 ring-[var(--mp-line)]"
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[14px] font-semibold">{s.label}</p>
                <p
                  className="text-[13px] font-semibold tabular-nums"
                  style={{ color: enough ? HUES.green.d : "#c02626" }}
                >
                  {words} / {s.task.minWords} words
                </p>
              </div>
              <ul className="mt-3 space-y-2 text-[14px] leading-snug text-[var(--mp-ink-2)]">
                {SELF_CHECK[s.task.kind].map((item) => (
                  <li key={item} className="flex gap-2">
                    <Check
                      className="mt-[3px] h-3.5 w-3.5 shrink-0 text-[var(--mp-faint)]"
                      strokeWidth={2.6}
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
