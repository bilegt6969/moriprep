"use client";
import "components/mp/mp.css";

import { useAuthUid } from "@/hooks/use-auth-uid";
import {
  latestAttempts,
  loadDraft,
  loadIeltsAttempts,
} from "@/lib/ielts/attempts";
import type { IeltsModule, IeltsTestSummary, IeltsVolume } from "@/types/ielts";
import { MpSegmented } from "components/mp/kit";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "hooks/use-reduced-motion";
import { formatBand, MODULE_META } from "./module-meta";
import { VolumeCover } from "./volume-cover";

const EASE = [0.23, 1, 0.32, 1] as const;
/** Critically damped: covers lift and settle without overshoot. */
const LIFT = { type: "spring", bounce: 0, duration: 0.35 } as const;

const MODULES: IeltsModule[] = ["reading", "listening", "writing"];

type Shelf = "all" | "cambridge" | "original";

type Resume = {
  kind: "draft" | "attempt";
  test: IeltsTestSummary;
  volume: IeltsVolume | undefined;
  detail: string;
};

const testHref = (t: Pick<IeltsTestSummary, "module" | "volume" | "testNo">) =>
  `/ielts/${t.module}/${t.volume}/${t.testNo}`;

const availableModules = (v: IeltsVolume) =>
  MODULES.filter((m) => v.modules[m] > 0);

/** The IELTS shelf: every book, newest first, each opening to its tests. */
export function IeltsLibrary({
  volumes,
  tests,
}: {
  volumes: IeltsVolume[];
  tests: IeltsTestSummary[];
}) {
  const reduceMotion = useReducedMotion();
  const { uid, ready } = useAuthUid();
  const [query, setQuery] = useState("");
  const [shelf, setShelf] = useState<Shelf>("all");
  const [open, setOpen] = useState<number | null>(null);
  const [resume, setResume] = useState<Resume | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());

  const byId = useMemo(() => new Map(tests.map((t) => [t.id, t])), [tests]);
  const volumeOf = useMemo(
    () => new Map(volumes.map((v) => [v.number, v])),
    [volumes],
  );

  // Pick up where the student left off: an unfinished test first, otherwise
  // the last one they submitted. Attempts are matched by test id, so they
  // survive a test moving to another volume.
  useEffect(() => {
    if (!ready) return;
    const attempts = loadIeltsAttempts(uid);
    setDone(new Set(latestAttempts(attempts).keys()));
    const draft = tests.find((t) => loadDraft(t.id, uid));
    if (draft) {
      setResume({
        kind: "draft",
        test: draft,
        volume: volumeOf.get(draft.volume),
        detail: "In progress, answers saved",
      });
      return;
    }
    const last = attempts.find((a) => byId.has(a.testId));
    if (!last) return setResume(null);
    const t = byId.get(last.testId)!;
    setResume({
      kind: "attempt",
      test: t,
      volume: volumeOf.get(t.volume),
      detail:
        last.score !== undefined
          ? `Last score ${last.score}/${last.total}, band ${formatBand(last.band ?? 0)}`
          : "Essay written",
    });
  }, [ready, uid, tests, byId, volumeOf]);

  const cambridgeCount = volumes.filter((v) => v.series === "cambridge").length;
  const cambridgeTests = tests.filter((t) => volumeOf.get(t.volume)?.series === "cambridge");
  const questionCount = cambridgeTests.reduce((s, t) => s + t.questionCount, 0);

  const fan = volumes
    .filter((v) => v.series === "cambridge")
    .sort((a, b) => b.number - a.number)
    .slice(0, 3);

  const q = query.trim().toLowerCase();
  const visible = volumes
    .filter((v) => shelf === "all" || v.series === shelf)
    .filter(
      (v) =>
        !q ||
        `${v.title} ${v.shortTitle} ${availableModules(v).join(" ")}`
          .toLowerCase()
          .includes(q) ||
        tests.some((t) => t.volume === v.number && t.title.toLowerCase().includes(q)),
    )
    // Newest book first; our originals sit after the Cambridge shelf.
    .sort((a, b) =>
      a.series === b.series ? b.number - a.number : a.series === "cambridge" ? -1 : 1,
    );

  return (
    <main className="mp min-h-screen bg-white px-4 pb-20 pt-8 font-sans antialiased md:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-[1240px]">
        <nav className="mb-6 flex items-center gap-1.5 text-[13px] font-medium text-[#86868b]">
          <Link href="/practice-test" className="transition-colors hover:text-[#1d1d1f]">
            Practice tests
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-[#545459]">IELTS</span>
        </nav>

        <motion.header
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="mb-10 grid items-center gap-10 md:mb-12 lg:grid-cols-[minmax(0,1fr)_340px]"
        >
          <div>
          <p className="mp-eyebrow mb-3" style={{ color: "#0e9aa7" }}>
            IELTS Academic
          </p>
          <h1 className="mp-display max-w-[15ch]">Every Cambridge book, one shelf.</h1>
          <p className="mp-lede mt-4 max-w-[34rem]">
            Cambridge IELTS reading tests, timed like test day and marked the
            moment you submit, with a band score for every attempt.
          </p>

          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
            {(
              [
                [cambridgeCount, "books"],
                [cambridgeTests.length, "reading tests"],
                [questionCount.toLocaleString("en-US"), "questions"],
              ] as const
            ).map(([n, label]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="mt-1.5 text-[13px] text-[#86868b]">{label}</dt>
                <dd className="text-[32px] font-semibold leading-none tracking-[-0.035em] text-[#1d1d1f] tabular-nums">
                  {n}
                </dd>
              </div>
            ))}
          </dl>
          </div>
          <CoverFan volumes={fan} reduceMotion={reduceMotion} />
        </motion.header>

        <AnimatePresence initial={false}>
          {resume && (
            <motion.section
              key="resume"
              aria-label="Pick up where you left off"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="mb-10"
            >
              <Link
                href={testHref(resume.test)}
                className="group flex items-center gap-4 rounded-[22px] bg-[#f5f5f7] p-3 pr-5 transition-[background-color,transform] duration-150 ease-out hover:bg-[#efeff2] active:scale-[0.99]"
              >
                <div className="w-14 shrink-0 overflow-hidden rounded-[10px] shadow-[0_8px_18px_-10px_rgba(0,0,0,0.45)]">
                  <VolumeCover
                    size="thumb"
                    volume={{
                      number: resume.test.volume,
                      series: resume.volume?.series ?? "cambridge",
                    }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#86868b]">
                    {resume.kind === "draft" ? "Continue" : "Jump back in"}
                  </p>
                  <p className="mt-1 truncate text-[17px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                    {resume.test.title}
                  </p>
                  <p className="mt-0.5 truncate text-[13px] text-[#86868b]">
                    {resume.volume?.title} · Test {resume.test.testNo} · {resume.detail}
                  </p>
                </div>
                <span className="mp-btn mp-btn--sm mp-btn--ink hidden shrink-0 sm:inline-flex">
                  {resume.kind === "draft" ? "Resume" : "Retake"}
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#86868b] sm:hidden" aria-hidden="true" />
              </Link>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Translucent toolbar: the shelf scrolls underneath it. */}
        <div className="sticky top-0 z-10 -mx-4 mb-8 flex flex-col gap-3 bg-white/80 px-4 py-3 backdrop-blur-xl backdrop-saturate-150 sm:flex-row sm:items-center sm:justify-between md:-mx-8 md:px-8 lg:-mx-12 lg:px-12">
          <MpSegmented<Shelf>
            label="Which books to show"
            value={shelf}
            onChange={setShelf}
            options={[
              { value: "all", label: "All" },
              { value: "cambridge", label: "Cambridge" },
              { value: "original", label: "Originals" },
            ]}
          />
          <label className="flex h-10 w-full items-center gap-2.5 rounded-full bg-[#f5f5f7] px-4 text-[#86868b] transition-shadow focus-within:ring-2 focus-within:ring-[#0e9aa7]/30 sm:w-[280px]">
            <Search className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search books or passages"
              aria-label="Search books or passages"
              className="min-w-0 flex-1 bg-transparent text-[16px] text-[#1d1d1f] outline-none placeholder:text-[#86868b] sm:text-[14px]"
            />
          </label>
        </div>

        {visible.length > 0 ? (
          <section
            aria-label="IELTS books"
            className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 md:gap-x-7 md:gap-y-12 lg:grid-cols-4 xl:grid-cols-5"
          >
            {visible.map((v, index) => {
              const mods = availableModules(v);
              const inBook = tests.filter((t) => t.volume === v.number);
              const finished = inBook.filter((t) => done.has(t.id)).length;
              const expanded = open === v.number;
              const pressable =
                "group block w-full rounded-[14px] text-left outline-none transition-transform duration-150 ease-out focus-visible:ring-2 focus-visible:ring-[#0066CC]/50 focus-visible:ring-offset-4 active:scale-[0.97]";
              const card = (
                <>
                  <motion.div
                    whileHover={reduceMotion ? undefined : { y: -6 }}
                    transition={LIFT}
                    className="rounded-[14px] shadow-[0_12px_28px_-18px_rgba(29,29,31,0.38),0_1px_4px_rgba(29,29,31,0.10)] transition-shadow duration-300 [@media(hover:hover)]:group-hover:shadow-[0_26px_46px_-24px_rgba(29,29,31,0.45)]"
                  >
                    <VolumeCover volume={v} />
                  </motion.div>
                  <div className="mt-3.5 flex min-w-0 items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-[15px] font-semibold leading-tight tracking-[-0.015em] text-[#1d1d1f] sm:text-[16px]">
                        {v.title}
                      </h2>
                      <p className="mt-1 text-[12px] text-[#86868b] tabular-nums">
                        {inBook.length} {inBook.length === 1 ? "test" : "tests"} ·{" "}
                        {mods.map((m) => MODULE_META[m].label).join(", ")}
                        {finished > 0 && ` · ${finished} done`}
                      </p>
                    </div>
                    {mods.length > 1 && (
                      <ChevronDown
                        aria-hidden="true"
                        className={`mt-0.5 h-4 w-4 shrink-0 text-[#86868b] transition-transform duration-200 ease-out ${expanded ? "rotate-180" : ""}`}
                      />
                    )}
                  </div>
                  {finished > 0 && (
                    <div aria-hidden="true" className="mt-2.5 h-[3px] overflow-hidden rounded-full bg-[#ececf0]">
                      <div
                        className="h-full rounded-full bg-[#0e9aa7]"
                        style={{ width: `${(finished / inBook.length) * 100}%` }}
                      />
                    </div>
                  )}
                </>
              );

              return (
                <motion.article
                  key={v.number}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: reduceMotion ? 0 : Math.min(index * 0.03, 0.24),
                    ease: EASE,
                  }}
                  className="min-w-0"
                >
                  {mods.length === 1 ? (
                    <Link href={`/ielts/${mods[0]}/${v.number}`} className={pressable}>
                      {card}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={`volume-${v.number}`}
                      onClick={() => setOpen(expanded ? null : v.number)}
                      className={pressable}
                    >
                      {card}
                    </button>
                  )}

                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div
                        id={`volume-${v.number}`}
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="mt-3 grid gap-1 rounded-2xl bg-[#f5f5f7] p-1.5">
                          {mods.map((m) => (
                            <Link
                              key={m}
                              href={`/ielts/${m}/${v.number}`}
                              className="group/skill flex min-h-11 items-center justify-between rounded-xl bg-white px-3 text-[13px] font-medium text-[#1d1d1f] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-transform duration-150 ease-out active:scale-[0.98]"
                            >
                              {MODULE_META[m].label}
                              <ArrowRight className="h-3.5 w-3.5 text-[#0066CC] transition-transform duration-200 [@media(hover:hover)]:group-hover/skill:translate-x-0.5" />
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.article>
              );
            })}
          </section>
        ) : (
          <div className="flex min-h-72 items-center justify-center rounded-[24px] bg-[#f5f5f7] px-6 text-center">
            <div>
              <p className="text-[17px] font-medium text-[#1d1d1f]">
                {q ? `Nothing matches “${query.trim()}”` : "No books here yet"}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setShelf("all");
                }}
                className="mt-3 text-[13px] font-medium text-[#0066CC] transition-opacity hover:opacity-75 active:opacity-60"
              >
                Show every book
              </button>
            </div>
          </div>
        )}

        <footer className="mt-16 border-t border-[#ececec] pt-6 text-[12px] leading-relaxed text-[#86868b]">
          <p>
            Cambridge IELTS reading tests © Cambridge University Press &amp;
            Assessment, used under licence. Tests whose diagrams or tables
            could not be reproduced faithfully are left out rather than shown
            incomplete.
          </p>
          <p className="mt-1">
            Mori Prep Originals are written in-house in the IELTS Academic
            format and include listening and writing.
          </p>
        </footer>
      </div>
    </main>
  );
}

/**
 * The newest three books, fanned like a hand of cards. Hovering spreads the
 * fan; a critically damped spring keeps it calm.
 */
function CoverFan({
  volumes,
  reduceMotion,
}: {
  volumes: IeltsVolume[];
  reduceMotion: boolean;
}) {
  if (volumes.length < 3) return null;
  // Back to front: third-newest on the left, newest on top in the middle.
  const cards = [
    { v: volumes[2], rest: { x: -78, rotate: -11, y: 14 }, open: { x: -112, rotate: -15, y: 18 } },
    { v: volumes[1], rest: { x: 78, rotate: 11, y: 14 }, open: { x: 112, rotate: 15, y: 18 } },
    { v: volumes[0], rest: { x: 0, rotate: 0, y: 0 }, open: { x: 0, rotate: 0, y: -8 } },
  ];
  return (
    <motion.div
      aria-hidden="true"
      initial="rest"
      animate="rest"
      whileHover={reduceMotion ? undefined : "open"}
      className="relative hidden h-[300px] items-center justify-center lg:flex"
    >
      {cards.map(({ v, rest, open }) => (
        <motion.div
          key={v.number}
          variants={{ rest, open }}
          transition={{ type: "spring", bounce: 0, duration: 0.5 }}
          className="absolute w-[168px] overflow-hidden rounded-[14px] shadow-[0_30px_50px_-24px_rgba(18,18,18,0.5),0_2px_6px_rgba(18,18,18,0.12)]"
          style={{ transformOrigin: "50% 110%" }}
        >
          <VolumeCover volume={v} />
        </motion.div>
      ))}
    </motion.div>
  );
}
