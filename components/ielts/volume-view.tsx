"use client";

import { useAuthUid } from "@/hooks/use-auth-uid";
import {
  latestAttempts,
  loadDraft,
  loadIeltsAttempts,
  type IeltsAttempt,
} from "@/lib/ielts/attempts";
import type { IeltsModule, IeltsTestSummary, IeltsVolume } from "@/types/ielts";
import "components/mp/mp.css";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useReducedMotion } from "hooks/use-reduced-motion";
import { formatBand, MODULE_META, passageTitles, testTitle } from "./module-meta";
import { coverTheme, VolumeCover } from "./volume-cover";

/*
 * A book's page, laid out like a store product page: cover and one primary
 * action up top, a strip of facts, the tests as a track list, then other
 * books to keep browsing.
 */

const SPRING = { type: "spring", bounce: 0, duration: 0.45 } as const;

const ABOUT: Record<IeltsModule, string> = {
  reading:
    "Three passages and 40 questions per test, timed at 60 minutes like the real paper. Every Academic question type, marked the moment you submit, with the band from the published raw-score table.",
  listening:
    "Four recordings and 40 questions. Hear each recording once and answer as you go, just like test day.",
  writing:
    "Task 1 and Task 2 under one clock, with a live word count and a self-check against the band descriptors.",
};

export function VolumeView({
  module,
  volume,
  tests,
  others,
}: {
  module: IeltsModule;
  volume: IeltsVolume;
  tests: IeltsTestSummary[];
  others: IeltsVolume[];
}) {
  const reduce = useReducedMotion();
  const { uid, ready } = useAuthUid();
  const [last, setLast] = useState<Map<string, IeltsAttempt>>(new Map());
  const [drafts, setDrafts] = useState<Set<string>>(new Set());
  const meta = MODULE_META[module];
  const theme = coverTheme(volume);

  useEffect(() => {
    if (!ready) return;
    setLast(latestAttempts(loadIeltsAttempts(uid)));
    setDrafts(new Set(tests.filter((t) => loadDraft(t.id, uid)).map((t) => t.id)));
  }, [ready, uid, tests]);

  const href = (t: IeltsTestSummary) => `/ielts/${module}/${volume.number}/${t.testNo}`;
  const inProgress = tests.find((t) => drafts.has(t.id));
  const next = inProgress ?? tests.find((t) => !last.has(t.id)) ?? tests[0];
  const primary = inProgress
    ? `Resume Test ${inProgress.testNo}`
    : last.has(next.id)
      ? `Retake Test ${next.testNo}`
      : `Start Test ${next.testNo}`;
  const bands = tests
    .map((t) => last.get(t.id)?.band)
    .filter((b): b is number => typeof b === "number");
  const best = bands.length ? Math.max(...bands) : null;
  const questions = tests.reduce((s, t) => s + t.questionCount, 0);
  const doneCount = tests.filter((t) => last.has(t.id)).length;

  const facts: [string, string, string][] = [
    ["Tests", String(tests.length), tests.length === 1 ? "test" : "tests"],
    module === "writing"
      ? ["Tasks", String(tests.reduce((s, t) => s + t.sectionCount, 0)), "to write"]
      : ["Questions", String(questions), "in all"],
    ["Time", String(tests[0]?.durationMin ?? 60), "min each"],
    ["Done", `${doneCount}/${tests.length}`, "tests"],
    ["Best", best === null ? "—" : formatBand(best), "band"],
  ];

  return (
    <main className="mp min-h-screen bg-white pb-24 font-sans antialiased">
      {/* Header on the book's own colour, fading into the page. */}
      <div
        className="relative isolate mx-auto max-w-[1180px] overflow-hidden rounded-b-[36px] md:mt-2 md:rounded-[36px]"
        style={{
          background: `radial-gradient(80% 120% at 15% 0%, ${theme.bg}38 0%, transparent 60%), linear-gradient(180deg, ${theme.bg}1a 0%, ${theme.bg}08 70%, ${theme.bg}00 100%)`,
        }}
      >
        <div className="mx-auto w-full max-w-[1100px] px-4 pb-10 pt-6 md:px-8">
          <Link
            href="/ielts"
            className="inline-flex items-center gap-0.5 rounded-full py-1 pr-2 text-[15px] font-medium text-[#0071e3] transition-opacity active:opacity-60"
          >
            <ChevronLeft className="h-5 w-5" />
            IELTS
          </Link>

          <div className="mt-6 grid items-end gap-8 sm:grid-cols-[200px_minmax(0,1fr)] md:grid-cols-[240px_minmax(0,1fr)] md:gap-12">
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={SPRING}
              className="mx-auto w-[180px] overflow-hidden rounded-[14px] shadow-[0_34px_56px_-26px_rgba(0,0,0,0.6),0_2px_6px_rgba(0,0,0,0.1)] sm:mx-0 sm:w-full"
            >
              <VolumeCover volume={volume} size="hero" />
            </motion.div>

            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING, delay: reduce ? 0 : 0.05 }}
              className="min-w-0 text-center sm:text-left"
            >
              <p className="text-[13px] font-semibold uppercase tracking-[0.08em]" style={{ color: theme.bg }}>
                IELTS Academic · {meta.label}
              </p>
              <h1 className="mt-2 text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-[#1d1d1f] md:text-[48px]">
                {volume.title}
              </h1>
              <p className="mt-2 text-[15px] text-[#86868b]">
                {volume.series === "cambridge"
                  ? "Cambridge University Press & Assessment"
                  : "Written by the Mori Prep team"}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                <Link
                  href={href(next)}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0071e3] px-6 text-[15px] font-semibold text-white shadow-[0_8px_20px_-10px_rgba(0,113,227,0.8)] transition-[transform,background-color] duration-150 ease-out active:scale-[0.97] [@media(hover:hover)]:hover:bg-[#0077ed]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {primary}
                </Link>
                <span className="max-w-[28ch] truncate text-[13px] text-[#86868b]">
                  {testTitle(next)}
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1100px] px-4 md:px-8">
        {/* Facts strip, App Store style: label, big value, caption. */}
        <dl className="-mx-4 flex snap-x overflow-x-auto border-y border-[#e8e8ed] py-4 [scrollbar-width:none] sm:mx-0 [&::-webkit-scrollbar]:hidden">
          {facts.map(([label, value, caption], i) => (
            <div
              key={label}
              className={`flex min-w-[112px] flex-1 snap-start flex-col items-center px-4 text-center ${
                i ? "border-l border-[#e8e8ed]" : ""
              }`}
            >
              <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#86868b]">
                {label}
              </dt>
              <dd className="mt-1 text-[22px] font-bold leading-none tracking-[-0.02em] text-[#515154] tabular-nums">
                {value}
              </dd>
              <dd className="mt-1 text-[12px] text-[#86868b]">{caption}</dd>
            </div>
          ))}
        </dl>

        {/* Tests as a track list. */}
        <section aria-label="Tests" className="mt-10">
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
            Tests
          </h2>
          <ol className="mt-3 divide-y divide-[#e8e8ed] border-y border-[#e8e8ed]">
            {tests.map((t, i) => {
              const a = last.get(t.id);
              const drafting = drafts.has(t.id);
              return (
                <motion.li
                  key={t.id}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: reduce ? 0 : 0.08 + i * 0.04, ease: [0.23, 1, 0.32, 1] }}
                >
                  <Link
                    href={href(t)}
                    className="group -mx-3 flex items-center gap-4 rounded-[14px] px-3 py-4 transition-colors duration-150 active:bg-[#f2f2f4] [@media(hover:hover)]:hover:bg-[#f5f5f7]"
                  >
                    <span className="w-8 shrink-0 text-center text-[22px] font-semibold tracking-[-0.02em] text-[#c7c7cc] tabular-nums transition-colors group-hover:text-[#86868b]">
                      {t.testNo}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16px] font-semibold tracking-[-0.015em] text-[#1d1d1f]">
                        {testTitle(t)}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-[#86868b] sm:line-clamp-1">
                        {(() => {
                          const rest = passageTitles(t.sectionTitles).filter(
                            (x) => x !== testTitle(t),
                          );
                          return rest.length ? `Also: ${rest.join(" · ")}` : `${t.durationMin} min`;
                        })()}
                      </p>
                    </div>
                    <div className="hidden shrink-0 text-right text-[13px] text-[#86868b] tabular-nums md:block">
                      {t.durationMin} min
                      <br />
                      {module === "writing" ? `${t.sectionCount} tasks` : `${t.questionCount} questions`}
                    </div>
                    {a ? (
                      <span className="shrink-0 rounded-full bg-[#e3f5e9] px-3 py-1 text-[13px] font-semibold text-[#1a7f3c] tabular-nums">
                        {a.band !== undefined ? formatBand(a.band) : "Done"}
                      </span>
                    ) : drafting ? (
                      <span className="shrink-0 rounded-full bg-[#fff1e0] px-3 py-1 text-[13px] font-semibold text-[#b25d00]">
                        Paused
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-[#f2f2f4] px-3.5 py-1 text-[13px] font-semibold text-[#0071e3] transition-colors group-hover:bg-[#e8e8ed]">
                        Start
                      </span>
                    )}
                  </Link>
                </motion.li>
              );
            })}
          </ol>
        </section>

        <section aria-label="About" className="mt-10 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
              About this book
            </h2>
            <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-[#515154]">
              {ABOUT[module]}
            </p>
          </div>
          {volume.attribution && (
            <div className="self-end rounded-[16px] bg-[#f5f5f7] px-4 py-3 text-[13px] leading-relaxed text-[#86868b]">
              {volume.attribution}
            </div>
          )}
        </section>

        {others.length > 0 && (
          <section aria-label="More books" className="mt-12">
            <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
              More books
            </h2>
            <div className="-mx-4 mt-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 pt-1 [scrollbar-width:none] sm:gap-5 [&::-webkit-scrollbar]:hidden">
              {others.map((v) => {
                const m = (["reading", "listening", "writing"] as const).find(
                  (x) => v.modules[x] > 0,
                )!;
                return (
                  <Link
                    key={v.number}
                    href={`/ielts/${m}/${v.number}`}
                    className="group w-[112px] shrink-0 snap-start sm:w-[128px]"
                  >
                    <div className="overflow-hidden rounded-[10px] shadow-[0_10px_22px_-14px_rgba(0,0,0,0.55)] transition-transform duration-150 ease-out group-active:scale-[0.97]">
                      <VolumeCover volume={v} />
                    </div>
                    <p className="mt-2 truncate text-[13px] font-semibold text-[#1d1d1f]">
                      {v.title}
                    </p>
                  </Link>
                );
              })}
              <Link
                href="/ielts"
                className="grid w-[112px] shrink-0 place-items-center rounded-[10px] bg-[#f5f5f7] text-[13px] font-semibold text-[#0071e3] sm:w-[128px]"
                style={{ aspectRatio: "4 / 5" }}
              >
                <span className="flex items-center gap-0.5">
                  All books <ChevronRight className="h-4 w-4" />
                </span>
              </Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
