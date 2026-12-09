"use client";
import "components/mp/mp.css";

import { useAuthUid } from "@/hooks/use-auth-uid";
import {
  latestAttempts,
  loadDraft,
  loadIeltsAttempts,
} from "@/lib/ielts/attempts";
import type { IeltsModule, IeltsTestSummary, IeltsVolume } from "@/types/ielts";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "hooks/use-reduced-motion";
import { formatBand, MODULE_META, prettyTitle, testTitle } from "./module-meta";
import { coverTheme, VolumeCover } from "./volume-cover";

/*
 * The IELTS library, laid out like a bookstore: a featured book, the test
 * you were in the middle of, then shelves you swipe through. Search turns
 * the page into results for books and passages.
 */

const EASE = [0.23, 1, 0.32, 1] as const;
/** Critically damped by default; nothing here was flicked. */
const SPRING = { type: "spring", bounce: 0, duration: 0.4 } as const;
const MODULES: IeltsModule[] = ["reading", "listening", "writing"];

const testHref = (t: Pick<IeltsTestSummary, "module" | "volume" | "testNo">) =>
  `/ielts/${t.module}/${t.volume}/${t.testNo}`;
const modulesOf = (v: IeltsVolume) => MODULES.filter((m) => v.modules[m] > 0);
const volumeHref = (v: IeltsVolume) => `/ielts/${modulesOf(v)[0]}/${v.number}`;

type Resume = {
  kind: "draft" | "attempt";
  test: IeltsTestSummary;
  volume?: IeltsVolume;
  detail: string;
};

export function IeltsLibrary({
  volumes,
  tests,
}: {
  volumes: IeltsVolume[];
  tests: IeltsTestSummary[];
}) {
  const reduce = useReducedMotion();
  const { uid, ready } = useAuthUid();
  const [query, setQuery] = useState("");
  const [resume, setResume] = useState<Resume | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());

  const byId = useMemo(() => new Map(tests.map((t) => [t.id, t])), [tests]);
  const volumeOf = useMemo(
    () => new Map(volumes.map((v) => [v.number, v])),
    [volumes],
  );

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
        detail: "In progress · answers saved",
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
          ? `${last.score}/${last.total} · band ${formatBand(last.band ?? 0)}`
          : "Essay written",
    });
  }, [ready, uid, tests, byId, volumeOf]);

  const cambridge = volumes
    .filter((v) => v.series === "cambridge")
    .sort((a, b) => b.number - a.number);
  const originals = volumes.filter((v) => v.series === "original");
  const featured = cambridge[0];
  const featuredTests = tests.filter((t) => t.volume === featured?.number);
  const nextInFeatured =
    featuredTests.find((t) => !done.has(t.id)) ?? featuredTests[0];
  const readingCount = tests.filter((t) => t.volume < 100).length;

  const q = query.trim().toLowerCase();

  return (
    <main className="mp min-h-screen bg-white pb-24 pt-6 font-sans antialiased">
      <div className="mx-auto w-full max-w-[1180px] px-4 md:px-8">
        {/* Large title + search, like the top of a store tab. */}
        <header className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[13px] font-semibold text-[#86868b]">
              {readingCount} reading tests · {cambridge.length} Cambridge books
            </p>
            <h1 className="mt-1 text-[34px] font-bold leading-[1.05] tracking-[-0.025em] text-[#1d1d1f] md:text-[40px]">
              IELTS
            </h1>
          </div>
          <label className="flex h-10 w-full items-center gap-2 rounded-[12px] bg-[#f2f2f4] px-3 text-[#86868b] transition-shadow focus-within:ring-2 focus-within:ring-[#0071e3]/35 sm:w-[300px]">
            <Search className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Books, passages, topics"
              aria-label="Search books and passages"
              className="min-w-0 flex-1 bg-transparent text-[16px] text-[#1d1d1f] outline-none placeholder:text-[#86868b] sm:text-[15px] [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="grid h-5 w-5 place-items-center rounded-full bg-[#86868b] text-white transition-transform duration-100 active:scale-90"
              >
                <X className="h-3 w-3" strokeWidth={3} />
              </button>
            )}
          </label>
        </header>
      </div>

      <AnimatePresence mode="popLayout" initial={false}>
        {q ? (
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <SearchResults
              q={q}
              volumes={volumes}
              tests={tests}
              volumeOf={volumeOf}
            />
          </motion.div>
        ) : (
          <motion.div
            key="browse"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <div className="mx-auto w-full max-w-[1180px] px-4 md:px-8">
              {featured && nextInFeatured && (
                <Featured
                  volume={featured}
                  tests={featuredTests}
                  next={nextInFeatured}
                  reduce={reduce}
                />
              )}

              {resume && (
                <section aria-label="Continue" className="mt-10">
                  <SectionTitle>
                    {resume.kind === "draft" ? "Continue" : "Jump back in"}
                  </SectionTitle>
                  <Link
                    href={testHref(resume.test)}
                    className="group mt-3 flex items-center gap-4 rounded-[20px] bg-[#f5f5f7] p-3 pr-4 transition-[background-color,transform] duration-150 ease-out active:scale-[0.99] [@media(hover:hover)]:hover:bg-[#efeff1]"
                  >
                    <div className="w-[52px] shrink-0 overflow-hidden rounded-[8px] shadow-[0_6px_14px_-8px_rgba(0,0,0,0.5)]">
                      <VolumeCover
                        size="thumb"
                        volume={{
                          number: resume.test.volume,
                          series: resume.volume?.series ?? "cambridge",
                        }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16px] font-semibold tracking-[-0.015em] text-[#1d1d1f]">
                        {testTitle(resume.test)}
                      </p>
                      <p className="mt-0.5 truncate text-[13px] text-[#86868b]">
                        {resume.volume?.title} · Test {resume.test.testNo} ·{" "}
                        {resume.detail}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#0071e3] px-4 py-1.5 text-[14px] font-semibold text-white">
                      {resume.kind === "draft" ? "Resume" : "Retake"}
                    </span>
                  </Link>
                </section>
              )}
            </div>

            <Shelf
              title="New in the series"
              subtitle="The latest Cambridge books"
              volumes={cambridge.slice(0, 6)}
              tests={tests}
              done={done}
              size="large"
            />
            <Shelf
              title="The complete series"
              subtitle="Every Cambridge book with tests you can take"
              volumes={cambridge}
              tests={tests}
              done={done}
            />
            {originals.length > 0 && (
              <Shelf
                title="Mori Prep Originals"
                subtitle="Written in-house · Reading, Listening and Writing"
                volumes={originals}
                tests={tests}
                done={done}
              />
            )}

            <footer className="mx-auto mt-16 w-full max-w-[1180px] px-4 md:px-8">
              <p className="border-t border-[#e8e8ed] pt-5 text-[12px] leading-relaxed text-[#86868b]">
                Cambridge IELTS reading tests © Cambridge University Press &amp;
                Assessment, used under licence. Tests whose diagrams or tables
                could not be reproduced faithfully are left out rather than
                shown incomplete.
              </p>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

/* -------------------------------------------------------------------------- */

function SectionTitle({
  children,
  subtitle,
  action,
}: {
  children: ReactNode;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
          {children}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-[14px] text-[#86868b]">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}

/** The hero: the newest book on its own colour, like a store's feature card. */
function Featured({
  volume,
  tests,
  next,
  reduce,
}: {
  volume: IeltsVolume;
  tests: IeltsTestSummary[];
  next: IeltsTestSummary;
  reduce: boolean;
}) {
  const theme = coverTheme(volume);
  return (
    <motion.section
      aria-label={`Featured: ${volume.title}`}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="relative isolate overflow-hidden rounded-[28px] text-white"
      style={{ backgroundColor: theme.bg }}
    >
      {/* Depth: a soft light from the top and a vignette toward the edges. */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(90%_70%_at_75%_10%,rgba(255,255,255,0.22),transparent_60%),radial-gradient(70%_90%_at_0%_100%,rgba(0,0,0,0.35),transparent_70%)]" />
      <div className="grid items-center gap-8 p-6 sm:p-9 md:grid-cols-[minmax(0,1fr)_280px] md:p-12">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/70">
            New · {volume.title}
          </p>
          <h2 className="mt-3 max-w-[16ch] text-[34px] font-bold leading-[1.04] tracking-[-0.03em] md:text-[48px]">
            {tests.length} new reading tests, marked the moment you finish.
          </h2>
          <ul className="mt-5 hidden max-w-[44ch] space-y-1 text-[15px] text-white/75 sm:block">
            {tests.slice(0, 3).map((t) => (
              <li key={t.id} className="truncate">
                Test {t.testNo} · {testTitle(t)}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href={testHref(next)}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-semibold text-[#1d1d1f] transition-transform duration-150 ease-out active:scale-[0.97]"
            >
              Start Test {next.testNo}
            </Link>
            <Link
              href={volumeHref(volume)}
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white/15 px-5 text-[15px] font-semibold text-white backdrop-blur-md transition-[transform,background-color] duration-150 ease-out active:scale-[0.97] [@media(hover:hover)]:hover:bg-white/25"
            >
              View book <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
        <motion.div
          whileHover={reduce ? undefined : { rotate: -2, y: -6 }}
          transition={SPRING}
          className="mx-auto hidden w-[230px] md:block md:w-[260px]"
        >
          <div className="overflow-hidden rounded-[16px] shadow-[0_40px_60px_-28px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.08)]">
            <VolumeCover volume={volume} size="hero" />
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
}

/**
 * A horizontal shelf: native momentum scrolling with snap points, arrow
 * buttons on pointer devices, and edges that fade where content runs on.
 */
function Shelf({
  title,
  subtitle,
  volumes,
  tests,
  done,
  size = "regular",
}: {
  title: string;
  subtitle?: string;
  volumes: IeltsVolume[];
  tests: IeltsTestSummary[];
  done: Set<string>;
  size?: "regular" | "large";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const reduce = useReducedMotion();

  const measure = () => {
    const el = ref.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft < 8,
      end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8,
    });
  };
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const page = (dir: 1 | -1) =>
    ref.current?.scrollBy({
      left: dir * ref.current.clientWidth * 0.85,
      behavior: reduce ? "auto" : "smooth",
    });

  const width = size === "large" ? "w-[168px] sm:w-[200px]" : "w-[132px] sm:w-[156px]";

  return (
    <section aria-label={title} className="mt-12">
      <div className="mx-auto w-full max-w-[1180px] px-4 md:px-8">
        <SectionTitle
          subtitle={subtitle}
          action={
            <div className="hidden gap-2 [@media(hover:hover)]:flex">
              {([-1, 1] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => page(d)}
                  disabled={d < 0 ? edges.start : edges.end}
                  aria-label={d < 0 ? `Scroll ${title} back` : `Scroll ${title} forward`}
                  className="grid h-8 w-8 place-items-center rounded-full bg-[#f2f2f4] text-[#1d1d1f] transition-[opacity,transform] duration-150 active:scale-90 disabled:opacity-35"
                >
                  {d < 0 ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
              ))}
            </div>
          }
        >
          {title}
        </SectionTitle>
      </div>
      <div
        ref={ref}
        onScroll={measure}
        className="mt-4 flex snap-x snap-proximity gap-4 overflow-x-auto scroll-smooth pb-6 pt-2 [scrollbar-width:none] sm:gap-6 [&::-webkit-scrollbar]:hidden"
        style={{
          paddingInline: "max(1rem, calc((100% - 1180px) / 2 + 2rem))",
          scrollPaddingInline: "max(1rem, calc((100% - 1180px) / 2 + 2rem))",
        }}
      >
        {volumes.map((v) => {
          const inBook = tests.filter((t) => t.volume === v.number);
          const finished = inBook.filter((t) => done.has(t.id)).length;
          return (
            <Link
              key={v.number}
              href={volumeHref(v)}
              className={`group shrink-0 snap-start outline-none ${width}`}
            >
              <motion.div
                whileHover={reduce ? undefined : { y: -6 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING}
                className="overflow-hidden rounded-[12px] shadow-[0_14px_28px_-18px_rgba(0,0,0,0.55),0_1px_3px_rgba(0,0,0,0.12)] transition-shadow duration-300 group-focus-visible:ring-2 group-focus-visible:ring-[#0071e3] group-focus-visible:ring-offset-2 [@media(hover:hover)]:group-hover:shadow-[0_24px_40px_-22px_rgba(0,0,0,0.6),0_1px_3px_rgba(0,0,0,0.12)]"
              >
                <VolumeCover volume={v} />
              </motion.div>
              <p className="mt-3 truncate text-[14px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">
                {v.title}
              </p>
              <p className="mt-0.5 truncate text-[13px] text-[#86868b] tabular-nums">
                {finished > 0
                  ? `${finished} of ${inBook.length} done`
                  : `${inBook.length} ${inBook.length === 1 ? "test" : "tests"} · ${modulesOf(v)
                      .map((m) => MODULE_META[m].label)
                      .join(", ")}`}
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** Search: matching books as covers, matching passages as rows. */
function SearchResults({
  q,
  volumes,
  tests,
  volumeOf,
}: {
  q: string;
  volumes: IeltsVolume[];
  tests: IeltsTestSummary[];
  volumeOf: Map<number, IeltsVolume>;
}) {
  const books = volumes.filter((v) =>
    `${v.title} ${v.shortTitle} book ${v.number}`.toLowerCase().includes(q),
  );
  const hits = tests.flatMap((t) =>
    t.sectionTitles
      .map((title, i) => ({ t, title, i }))
      .filter(({ title }) => title.toLowerCase().includes(q)),
  );

  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 md:px-8">
      {books.length === 0 && hits.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-[20px] font-semibold text-[#1d1d1f]">No results</p>
          <p className="mt-1 text-[15px] text-[#86868b]">
            Try a book number, like “17”, or a topic, like “ocean”.
          </p>
        </div>
      ) : (
        <>
          {books.length > 0 && (
            <section aria-label="Books" className="mt-2">
              <SectionTitle>Books</SectionTitle>
              <div className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">
                {books.map((v) => (
                  <Link key={v.number} href={volumeHref(v)} className="group">
                    <div className="overflow-hidden rounded-[10px] shadow-[0_10px_22px_-14px_rgba(0,0,0,0.5)] transition-transform duration-150 ease-out group-active:scale-[0.97]">
                      <VolumeCover volume={v} />
                    </div>
                    <p className="mt-2 truncate text-[13px] font-semibold text-[#1d1d1f]">
                      {v.title}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
          {hits.length > 0 && (
            <section aria-label="Passages" className="mt-10">
              <SectionTitle>Passages</SectionTitle>
              <ul className="mt-3 divide-y divide-[#e8e8ed] overflow-hidden rounded-[18px] bg-[#f5f5f7]">
                {hits.slice(0, 40).map(({ t, title, i }) => (
                  <li key={`${t.id}-${i}`}>
                    <Link
                      href={testHref(t)}
                      className="flex items-center gap-3 px-4 py-3 transition-colors duration-150 active:bg-[#e8e8ed] [@media(hover:hover)]:hover:bg-[#efeff1]"
                    >
                      <div className="w-9 shrink-0 overflow-hidden rounded-[5px]">
                        <VolumeCover
                          size="thumb"
                          volume={{
                            number: t.volume,
                            series: volumeOf.get(t.volume)?.series ?? "cambridge",
                          }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-[#1d1d1f]">
                          <Highlight text={prettyTitle(title)} q={q} />
                        </p>
                        <p className="truncate text-[13px] text-[#86868b]">
                          {volumeOf.get(t.volume)?.title} · Test {t.testNo} · Passage {i + 1}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#c7c7cc]" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-[3px] bg-[#ffe066]/70 text-inherit">
        {text.slice(i, i + q.length)}
      </mark>
      {text.slice(i + q.length)}
    </>
  );
}
