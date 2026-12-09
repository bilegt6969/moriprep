"use client";

import { useAuthUid } from "@/hooks/use-auth-uid";
import {
  latestAttempts,
  loadDraft,
  loadIeltsAttempts,
  type IeltsAttempt,
} from "@/lib/ielts/attempts";
import type { IeltsModule, IeltsTestSummary, IeltsVolume } from "@/types/ielts";
import { HUES } from "components/mp/kit";
import "components/mp/mp.css";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  Headphones,
  PenLine,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useReducedMotion } from "hooks/use-reduced-motion";
import { formatBand, MODULE_META } from "./module-meta";
import { VolumeCover } from "./volume-cover";

const ICONS = {
  reading: FileText,
  listening: Headphones,
  writing: PenLine,
} as const;

const LEDE: Record<IeltsModule, string> = {
  reading:
    "Timed passages with every Academic question type, marked the moment you submit.",
  listening:
    "Hear each recording once and answer as you go, just like test day.",
  writing:
    "Task 1 and Task 2 under one clock, with a word count and a self-check.",
};

export function VolumeView({
  module,
  volume,
  tests,
}: {
  module: IeltsModule;
  volume: IeltsVolume;
  tests: IeltsTestSummary[];
}) {
  const reduceMotion = useReducedMotion();
  const { uid, ready } = useAuthUid();
  const [last, setLast] = useState<Map<string, IeltsAttempt>>(new Map());
  const [inProgress, setInProgress] = useState<Set<string>>(new Set());
  const meta = MODULE_META[module];
  const hue = HUES[meta.hue];
  const Icon = ICONS[module];

  useEffect(() => {
    if (!ready) return;
    setLast(latestAttempts(loadIeltsAttempts(uid)));
    setInProgress(
      new Set(tests.filter((t) => loadDraft(t.id, uid)).map((t) => t.id)),
    );
  }, [ready, uid, tests]);

  const minutes = tests.reduce((sum, t) => sum + t.durationMin, 0);
  const doneCount = tests.filter((t) => last.has(t.id)).length;

  return (
    <main className="mp min-h-screen bg-white px-4 py-8 font-sans antialiased md:px-8 lg:px-12">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: reduceMotion ? 0 : 0.28,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="mx-auto w-full max-w-5xl"
      >
        <Link
          href="/ielts"
          className="mb-8 inline-flex items-center gap-2 text-[13px] font-medium text-[#86868b] transition-colors hover:text-[#1d1d1f]"
        >
          <ArrowLeft className="h-4 w-4" />
          All books
        </Link>

        <section className="grid items-center gap-8 rounded-[32px] bg-[#f5f5f7] p-5 md:grid-cols-[220px_1fr] md:p-8">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", bounce: 0, duration: 0.5 }}
            className="mx-auto w-[180px] overflow-hidden rounded-[16px] shadow-[0_26px_50px_-24px_rgba(0,0,0,0.5)] md:w-full"
          >
            <VolumeCover volume={volume} size="hero" />
          </motion.div>

          <div>
            <p className="mp-eyebrow" style={{ color: hue.c }}>
              {volume.title} · {meta.label}
            </p>
            <h1 className="mt-3 text-[38px] font-semibold leading-[1.04] tracking-[-0.04em] text-[#1d1d1f] md:text-[52px]">
              {volume.series === "cambridge"
                ? `${meta.label}, book ${volume.number}.`
                : `${meta.label}, our originals.`}
            </h1>
            <p className="mt-4 max-w-xl text-[16px] leading-[1.65] text-[#86868b]">
              {LEDE[module]}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[13px] text-[#545459]">
                <Icon className="h-4 w-4" style={{ color: hue.c }} />
                {tests.length} {tests.length === 1 ? "test" : "tests"}
              </span>
              <span className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[13px] text-[#545459]">
                <Clock3 className="h-4 w-4" style={{ color: hue.c }} />
                {minutes} minutes in all
              </span>
              {doneCount > 0 && (
                <span className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[13px] text-[#545459]">
                  <CheckCircle2 className="h-4 w-4" style={{ color: HUES.green.c }} />
                  {doneCount} of {tests.length} done
                </span>
              )}
            </div>
            {volume.attribution && (
              <p className="mt-5 text-[12px] text-[#86868b]">{volume.attribution}</p>
            )}
          </div>
        </section>

        <section
          aria-label="Tests"
          className="mt-8 grid gap-3 md:grid-cols-2"
        >
          {tests.map((t, i) => {
            const attempt = last.get(t.id);
            const resuming = inProgress.has(t.id);
            return (
              <motion.div
                key={t.id}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: reduceMotion ? 0 : 0.06 + i * 0.04,
                  ease: [0.23, 1, 0.32, 1],
                }}
              >
                <Link
                  href={`/ielts/${module}/${volume.number}/${t.testNo}`}
                  className="group flex h-full flex-col rounded-[26px] bg-white p-5 shadow-[0_0_0_1px_rgba(18,18,18,0.07),0_1px_2px_rgba(18,18,18,0.04)] transition-[box-shadow,transform] duration-200 ease-out active:scale-[0.985] md:p-6 [@media(hover:hover)]:hover:shadow-[0_0_0_1px_rgba(18,18,18,0.09),0_18px_40px_-24px_rgba(18,18,18,0.35)]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--mp-muted)]">
                        Test {t.testNo}
                      </p>
                      <p className="mt-1 text-[13px] text-[var(--mp-muted)] tabular-nums">
                        {t.durationMin} min ·{" "}
                        {module === "writing"
                          ? `${t.sectionCount} ${t.sectionCount === 1 ? "task" : "tasks"}`
                          : `${t.questionCount} questions`}
                      </p>
                    </div>
                    {attempt ? (
                      <span
                        className="rounded-full px-2.5 py-1 text-[12px] font-semibold tabular-nums"
                        style={{ background: HUES.green.t, color: HUES.green.d }}
                      >
                        {attempt.score !== undefined
                          ? `Band ${formatBand(attempt.band ?? 0)}`
                          : "Written"}
                      </span>
                    ) : resuming ? (
                      <span
                        className="rounded-full px-2.5 py-1 text-[12px] font-semibold"
                        style={{ background: HUES.orange.t, color: HUES.orange.d }}
                      >
                        In progress
                      </span>
                    ) : null}
                  </div>

                  <ol className="mt-5 flex-1 space-y-2.5">
                    {t.sectionTitles.map((title, k) => (
                      <li key={k} className="flex gap-3">
                        <span
                          className="mt-[1px] grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-semibold tabular-nums"
                          style={{ background: hue.t, color: hue.d }}
                        >
                          {k + 1}
                        </span>
                        <span className="min-w-0 text-[15px] font-medium leading-snug tracking-[-0.01em] text-[var(--mp-ink)] first-letter:uppercase">
                          {title}
                        </span>
                      </li>
                    ))}
                  </ol>

                  <div className="mt-6 flex items-center justify-between border-t border-[var(--mp-line)] pt-4">
                    <span className="text-[13px] text-[var(--mp-muted)] tabular-nums">
                      {attempt?.score !== undefined
                        ? `Last ${attempt.score}/${attempt.total}`
                        : resuming
                          ? "Answers saved"
                          : "Not started"}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--mp-ink)]">
                      {resuming ? "Resume" : attempt ? "Retake" : "Start"}
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out [@media(hover:hover)]:group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </section>
      </motion.div>
    </main>
  );
}
