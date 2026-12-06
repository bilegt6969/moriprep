"use client";

import { useAuthUid } from "@/hooks/use-auth-uid";
import {
  latestAttempts,
  loadDraft,
  loadIeltsAttempts,
  type IeltsAttempt,
} from "@/lib/ielts/attempts";
import type { IeltsModule, IeltsTestSummary } from "@/types/ielts";
import { HUES } from "components/mp/kit";
import "components/mp/mp.css";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  FileText,
  Headphones,
  PenLine,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useReducedMotion } from "hooks/use-reduced-motion";
import { formatBand, MODULE_META } from "./module-meta";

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
  volume: number;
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
          All volumes
        </Link>

        <section className="grid items-center gap-8 rounded-[32px] bg-[#f5f5f7] p-5 md:grid-cols-[240px_1fr] md:p-8">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[18px] bg-[#184A7C] shadow-[0_24px_50px_-24px_rgba(24,74,124,0.55)]">
            <div className="absolute left-[10%] top-[8%] text-[10px] font-semibold uppercase tracking-[0.2em] text-white/72">
              IELTS
            </div>
            <div className="absolute left-[10%] right-[8%] top-[22%]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f2c94c]">
                ACADEMIC
              </p>
              <p className="mt-2 text-[38px] font-medium leading-[0.92] tracking-[-0.05em] text-white">
                {meta.label}
                <br />
                practice
              </p>
            </div>
            <div className="absolute bottom-[7%] left-[10%] right-[8%] flex items-end justify-between">
              <span className="text-[10px] font-medium uppercase leading-relaxed tracking-[0.14em] text-white/65">
                Practice
                <br />
                series
              </span>
              <span className="text-[48px] font-medium leading-none tracking-[-0.06em] text-white">
                {volume}
              </span>
            </div>
          </div>

          <div>
            <p className="mp-eyebrow" style={{ color: hue.c }}>
              IELTS Academic · Volume {volume}
            </p>
            <h1 className="mt-3 text-[38px] font-medium leading-[1.04] tracking-[-0.04em] text-[#1d1d1f] md:text-[52px]">
              {meta.label}, volume {volume}.
            </h1>
            <p className="mt-4 max-w-xl text-[16px] leading-[1.65] text-[#86868b]">
              {LEDE[module]}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[13px] text-[#545459]">
                <Clock3 className="h-4 w-4" style={{ color: hue.c }} />{" "}
                {minutes} minutes
              </span>
              <span className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[13px] text-[#545459]">
                <Icon className="h-4 w-4" style={{ color: hue.c }} />{" "}
                {tests.length} {tests.length === 1 ? "test" : "tests"}
              </span>
            </div>
          </div>
        </section>

        <section aria-label="Tests" className="mt-10 grid gap-3">
          {tests.map((t) => {
            const attempt = last.get(t.id);
            const resuming = inProgress.has(t.id);
            return (
              <Link
                key={t.id}
                href={`/ielts/${module}/${volume}/${t.testNo}`}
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
