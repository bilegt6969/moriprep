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

        <section aria-label="Tests" className="mt-10 grid gap-3">
          {tests.map((t) => {
            const attempt = last.get(t.id);
            const resuming = inProgress.has(t.id);
            return (
              <Link
                key={t.id}
                href={`/ielts/${module}/${volume.number}/${t.testNo}`}
                className="mp-card mp-lift group flex items-center gap-4 !py-4"
              >
                <span
                  aria-hidden="true"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-[13px] text-[15px] font-semibold tabular-nums"
                  style={{ background: hue.t, color: hue.d }}
                >
                  {t.testNo}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-semibold tracking-[-0.015em]">
                    {t.title}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-[var(--mp-muted)]">
                    Test {t.testNo} · {t.durationMin} min ·{" "}
                    {module === "writing"
                      ? `${t.sectionCount} tasks`
                      : `${t.questionCount} questions`}
                    {attempt && (
                      <>
                        {" · "}
                        <span className="font-medium text-[var(--mp-ink-2)]">
                          {attempt.score !== undefined
                            ? `Last ${attempt.score}/${attempt.total}, band ${formatBand(attempt.band ?? 0)}`
                            : "Written"}
                        </span>
                      </>
                    )}
                  </span>
                </span>
                <span className="mp-btn mp-btn--sm mp-btn--soft shrink-0">
                  {resuming ? "Resume" : attempt ? "Retake" : "Start"}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 [@media(hover:hover)]:group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </section>
      </motion.div>
    </main>
  );
}
