"use client";

import type { IeltsModule } from "@/types/ielts";
import { HUES } from "components/mp/kit";
import { useEffect, useRef, useState } from "react";
import { formatClock, MODULE_META } from "./module-meta";

export interface IntroRow {
  label: string;
  title?: string;
  detail: string;
}

/**
 * The cover page of a paper: what's in it, how long it takes, and one way
 * in. Nothing is timed until the student presses Start.
 */
export function PaperIntro({
  module,
  heading,
  lede,
  rows,
  draftLeftSec,
  onStart,
  onStartOver,
  last,
  notes,
}: {
  module: IeltsModule;
  heading: string;
  lede: string;
  rows: IntroRow[];
  /** Time left on a paused paper; null when there isn't one. */
  draftLeftSec: number | null;
  onStart: () => void;
  onStartOver: () => void;
  last?: { summary: string; onReview: () => void } | null;
  notes: string[];
}) {
  const meta = MODULE_META[module];
  const resuming = draftLeftSec !== null;
  return (
    <div className="mx-auto max-w-[760px] pb-16 pt-4 md:pt-8">
      <p className="mp-eyebrow mb-3" style={{ color: HUES[meta.hue].d }}>
        {meta.label}
      </p>
      <h1 className="mp-h2 !text-[clamp(1.875rem,1.4rem+1.6vw,2.5rem)]">{heading}</h1>
      <p className="mp-lede mt-3 max-w-[38rem]">{lede}</p>

      <ol className="mt-8 divide-y divide-[var(--mp-line)] border-y border-[var(--mp-line)]">
        {rows.map((r) => (
          <li key={r.label} className="flex items-baseline gap-4 py-4">
            <span className="w-[5.5rem] shrink-0 text-[14px] font-medium text-[var(--mp-muted)] sm:w-[7.5rem]">
              {r.label}
            </span>
            <span className="min-w-0 flex-1 text-[15.5px] font-semibold leading-snug tracking-[-0.01em]">
              {r.title ?? r.label}
            </span>
            <span className="shrink-0 text-[13.5px] tabular-nums text-[var(--mp-muted)]">
              {r.detail}
            </span>
          </li>
        ))}
      </ol>

      <ul className="mt-6 space-y-1.5 text-[14px] leading-relaxed text-[var(--mp-ink-2)]">
        {notes.map((n) => (
          <li key={n} className="flex gap-2.5">
            <span
              aria-hidden="true"
              className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full"
              style={{ background: HUES[meta.hue].c }}
            />
            {n}
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        <AutoFocusButton onClick={onStart}>
          {resuming
            ? `Resume, ${formatClock(draftLeftSec)} left`
            : "Start test"}
        </AutoFocusButton>
        {resuming && (
          <button type="button" onClick={onStartOver} className="mp-btn mp-btn--soft mp-press">
            Start over
          </button>
        )}
      </div>

      {last && (
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[22px] bg-[var(--mp-panel)] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[14px] font-semibold">Your last attempt</p>
            <p className="mt-0.5 text-[14px] text-[var(--mp-muted)]">{last.summary}</p>
          </div>
          <button type="button" onClick={last.onReview} className="mp-btn mp-btn--white mp-btn--sm mp-press">
            {module === "writing" ? "Open it" : "Review answers"}
          </button>
        </div>
      )}
    </div>
  );
}

function AutoFocusButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <button ref={ref} type="button" onClick={onClick} className="mp-btn mp-btn--ink mp-press">
      {children}
    </button>
  );
}

/**
 * A paper's clock: counts up while `running`, from `startAt` seconds, using
 * wall-clock deltas so a throttled background tab still keeps time.
 */
export function usePaperClock(running: boolean, startAt: number) {
  const [elapsed, setElapsed] = useState(startAt);
  const base = useRef({ at: 0, from: startAt });

  useEffect(() => {
    setElapsed(startAt);
    base.current.from = startAt;
  }, [startAt]);

  useEffect(() => {
    if (!running) return;
    base.current.at = Date.now();
    const from = base.current.from;
    const id = window.setInterval(() => {
      setElapsed(from + Math.floor((Date.now() - base.current.at) / 1000));
    }, 1000);
    return () => {
      window.clearInterval(id);
      base.current.from = from + Math.floor((Date.now() - base.current.at) / 1000);
    };
  }, [running, startAt]);

  return elapsed;
}

/** "Thu 10 Dec" for an attempt date. */
export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
