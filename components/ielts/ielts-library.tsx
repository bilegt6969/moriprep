"use client";
import "components/mp/mp.css";

import { useAuthUid } from "@/hooks/use-auth-uid";
import {
  attemptBand,
  latestAttempts,
  loadDraft,
  loadIeltsAttempts,
  type IeltsAttempt,
  type IeltsDraft,
} from "@/lib/ielts/attempts";
import type { IeltsModule, IeltsTestSummary, IeltsVolume } from "@/types/ielts";
import { HUES, MpPage, MpSection, Rise } from "components/mp/kit";
import { ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  draftMinutesLeft,
  formatBand,
  isPlaceholder,
  MODULE_META,
  prettyTitle,
  testHref,
  testTitle,
  volumeHref,
} from "./module-meta";

type Progress = {
  last: Map<string, IeltsAttempt>;
  drafts: Map<string, IeltsDraft>;
};

/**
 * The IELTS library: the Cambridge books as a grid you can scan for what's
 * done, the short Originals as a list, and the test you were in the middle of
 * at the top.
 */
export function IeltsLibrary({
  volumes,
  tests,
}: {
  volumes: IeltsVolume[];
  tests: IeltsTestSummary[];
}) {
  const { uid, ready } = useAuthUid();
  const [query, setQuery] = useState("");
  const [progress, setProgress] = useState<Progress>({
    last: new Map(),
    drafts: new Map(),
  });

  useEffect(() => {
    if (!ready) return;
    const drafts = new Map<string, IeltsDraft>();
    for (const t of tests) {
      const d = loadDraft(t.id, uid);
      if (d) drafts.set(t.id, d);
    }
    setProgress({ last: latestAttempts(loadIeltsAttempts(uid)), drafts });
  }, [ready, uid, tests]);

  const books = useMemo(
    () =>
      volumes
        .filter((v) => v.series === "cambridge")
        .sort((a, b) => b.number - a.number),
    [volumes],
  );
  const originals = tests.filter((t) => t.volume >= 100);
  const cambridgeTests = tests.filter((t) => t.volume < 100);
  const range = books.length
    ? `${books[books.length - 1].number}–${books[0].number}`
    : "";

  // The newest unfinished draft, else nothing: a finished test is already
  // marked on its book below.
  const resume = useMemo(() => {
    let best: { test: IeltsTestSummary; draft: IeltsDraft } | null = null;
    for (const t of tests) {
      const d = progress.drafts.get(t.id);
      if (d && (!best || d.startedAt > best.draft.startedAt))
        best = { test: t, draft: d };
    }
    return best;
  }, [tests, progress.drafts]);

  const q = query.trim().toLowerCase();

  return (
    <MpPage>
      <Rise as="header" className="mb-10 flex items-end justify-between gap-6 md:mb-12">
        <div className="min-w-0 max-w-[42rem]">
          <p className="mp-eyebrow mb-3" style={{ color: HUES.teal.d }}>
            IELTS Academic
          </p>
          <h1 className="mp-display">Real papers, marked as you finish.</h1>
          <p className="mp-lede mt-4 max-w-[36rem]">
            {cambridgeTests.length} Reading tests from Cambridge IELTS {range}, timed
            like the exam and banded with the official table. Listening and
            Writing are in the Originals below.
          </p>
        </div>
        <img
          src="/character/student.png"
          alt=""
          className="pointer-events-none hidden w-[150px] shrink-0 select-none object-contain lg:block"
        />
      </Rise>

      {resume && (
        <Rise>
          <Link
            href={testHref(resume.test)}
            className="mp-card mp-card--white mp-press flex items-center gap-4 !py-5"
          >
            <div className="min-w-0 flex-1">
              <p
                className="text-[13px] font-semibold"
                style={{ color: HUES[MODULE_META[resume.test.module].hue].d }}
              >
                Continue {MODULE_META[resume.test.module].label}
              </p>
              <p className="mp-h3 mt-1 truncate">{testTitle(resume.test)}</p>
              <p className="mt-0.5 truncate text-[14px] text-[var(--mp-muted)]">
                {bookName(resume.test.volume, volumes)}, Test {resume.test.testNo}.{" "}
                {draftMinutesLeft(resume.draft, resume.test.durationMin)} min left
              </p>
            </div>
            <span className="mp-btn mp-btn--ink mp-btn--sm shrink-0">Resume</span>
          </Link>
        </Rise>
      )}

      <MpSection
        title="Reading"
        sub="Three passages, 40 questions and 60 minutes per test."
        action={
          <label className="flex h-10 w-full items-center gap-2 rounded-full bg-[var(--mp-panel)] px-3.5 text-[var(--mp-muted)] transition-shadow focus-within:ring-2 focus-within:ring-[var(--mp-blue)] sm:w-[280px]">
            <Search className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a passage or book"
              aria-label="Find a passage or book"
              className="min-w-0 flex-1 bg-transparent text-[16px] text-[var(--mp-ink)] outline-none placeholder:text-[var(--mp-muted)] sm:text-[15px] [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="mp-press grid h-6 w-6 place-items-center rounded-full text-[var(--mp-muted)] [@media(hover:hover)]:hover:bg-white"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.5} />
              </button>
            )}
          </label>
        }
      >
        {q ? (
          <SearchResults q={q} books={books} tests={cambridgeTests} volumes={volumes} />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {books.map((v) => (
              <li key={v.number}>
                <BookTile
                  volume={v}
                  tests={cambridgeTests.filter((t) => t.volume === v.number)}
                  progress={progress}
                />
              </li>
            ))}
          </ul>
        )}
      </MpSection>

      {originals.length > 0 && (
        <MpSection
          title="Mori Prep Originals"
          sub="Short sets we wrote ourselves, to try every part of the exam."
        >
          <ul className="divide-y divide-[var(--mp-line)] border-y border-[var(--mp-line)]">
            {originals.map((t) => (
              <OriginalRow key={t.id} test={t} progress={progress} />
            ))}
          </ul>
        </MpSection>
      )}

      <Rise as="section" className="mt-14">
        <p className="max-w-[70ch] text-[13px] leading-relaxed text-[var(--mp-muted)]">
          Cambridge IELTS Reading tests © Cambridge University Press &amp;
          Assessment, used under licence. Tests whose diagrams or tables could
          not be reproduced faithfully are left out rather than shown
          incomplete.
        </p>
      </Rise>
    </MpPage>
  );
}

function bookName(volume: number, volumes: IeltsVolume[]) {
  return volumes.find((v) => v.number === volume)?.title ?? `Book ${volume}`;
}

/**
 * One Cambridge book: its number, then a pill per test that fills in once
 * the test is done, so the grid shows at a glance what's left.
 */
function BookTile({
  volume,
  tests,
  progress,
}: {
  volume: IeltsVolume;
  tests: IeltsTestSummary[];
  progress: Progress;
}) {
  const hue = HUES.teal;
  const bands = tests
    .map((t) => progress.last.get(t.id))
    .map((a) => (a ? attemptBand(a) : null))
    .filter((b): b is number => b !== null);
  const best = bands.length ? Math.max(...bands) : null;
  const done = tests.filter((t) => progress.last.has(t.id)).length;

  return (
    <Link
      href={volumeHref(volume)}
      className="mp-press flex h-full flex-col rounded-[22px] bg-[var(--mp-panel)] p-4 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] sm:p-5 [@media(hover:hover)]:hover:bg-[#efeff2]"
    >
      <span className="sr-only">
        {volume.title}, {tests.length} {tests.length === 1 ? "test" : "tests"}
        {done ? `, ${done} done` : ""}
        {best !== null ? `, best band ${formatBand(best)}` : ""}
      </span>
      <div aria-hidden="true" className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-medium text-[var(--mp-muted)]">Book</span>
        {best !== null && (
          <span className="text-[13px] font-semibold tabular-nums" style={{ color: hue.d }}>
            Best {formatBand(best)}
          </span>
        )}
      </div>
      <p
        aria-hidden="true"
        className="mp-num mt-1 text-[40px] leading-none tracking-[-0.04em] text-[var(--mp-ink)]"
      >
        {volume.number}
      </p>
      <div aria-hidden="true" className="mt-auto flex flex-wrap gap-1 pt-5">
        {tests.map((t) => {
          const isDone = progress.last.has(t.id);
          const paused = !isDone && progress.drafts.has(t.id);
          return (
            <span
              key={t.id}
              className="grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[11.5px] font-semibold tabular-nums"
              style={
                isDone
                  ? { background: hue.c, color: "#fff" }
                  : paused
                    ? { background: "#fff", color: hue.d, boxShadow: `inset 0 0 0 1.5px ${hue.c}` }
                    : { background: "#fff", color: "var(--mp-muted)" }
              }
            >
              {t.testNo}
            </span>
          );
        })}
      </div>
    </Link>
  );
}

function OriginalRow({
  test,
  progress,
}: {
  test: IeltsTestSummary;
  progress: Progress;
}) {
  const meta = MODULE_META[test.module];
  const last = progress.last.get(test.id);
  const draft = progress.drafts.get(test.id);
  const detail: Record<IeltsModule, string> = {
    reading: `${test.questionCount} questions in ${test.durationMin} minutes`,
    listening: `${test.questionCount} questions in ${test.durationMin} minutes, read aloud by your browser`,
    writing: `Task 1 and Task 2 in ${test.durationMin} minutes, with a self-assessed band`,
  };
  const status = draft
    ? `${draftMinutesLeft(draft, test.durationMin)} min left`
    : last
      ? attemptBand(last) !== null
        ? `Band ${formatBand(attemptBand(last)!)}`
        : typeof last.score === "number"
          ? `${last.score} of ${last.total}`
          : "Written"
      : null;

  return (
    <li>
      <Link
        href={testHref(test)}
        className="group flex items-center gap-4 py-5 outline-none focus-visible:rounded-[14px] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
      >
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold" style={{ color: HUES[meta.hue].d }}>
            {meta.label}
          </p>
          <p className="mp-h3 mt-0.5">{testTitle(test)}</p>
          <p className="mt-1 text-[14px] leading-snug text-[var(--mp-muted)]">
            {detail[test.module]}
          </p>
        </div>
        {status && (
          <span className="hidden shrink-0 text-[13.5px] font-medium tabular-nums text-[var(--mp-muted)] sm:inline">
            {status}
          </span>
        )}
        <span className="mp-btn mp-btn--soft mp-btn--sm shrink-0 transition-colors group-hover:bg-[#ececef]">
          {draft ? "Resume" : last ? "Open" : "Start"}
        </span>
      </Link>
    </li>
  );
}

/** Search: matching books first, then passages by title. */
function SearchResults({
  q,
  books,
  tests,
  volumes,
}: {
  q: string;
  books: IeltsVolume[];
  tests: IeltsTestSummary[];
  volumes: IeltsVolume[];
}) {
  const bookHits = books.filter((v) =>
    `${v.title} book ${v.number}`.toLowerCase().includes(q),
  );
  const hits = tests.flatMap((t) =>
    t.sectionTitles
      .map((title, i) => ({ t, title, i }))
      .filter(
        ({ title }) => !isPlaceholder(title) && title.toLowerCase().includes(q),
      ),
  );

  if (!bookHits.length && !hits.length) {
    return (
      <div className="rounded-[22px] bg-[var(--mp-panel)] px-6 py-12 text-center">
        <p className="mp-h3">Nothing matches “{q}”.</p>
        <p className="mt-1 text-[15px] text-[var(--mp-muted)]">
          Try a book number, like 17, or a topic, like ocean.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[var(--mp-line)] border-y border-[var(--mp-line)]">
      {bookHits.map((v) => (
        <li key={`b${v.number}`}>
          <Link
            href={volumeHref(v)}
            className="flex items-center gap-3 py-4 outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
          >
            <span className="min-w-0 flex-1">
              <span className="mp-h3 block">{v.title}</span>
              <span className="text-[14px] text-[var(--mp-muted)]">
                {v.modules.reading} Reading {v.modules.reading === 1 ? "test" : "tests"}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--mp-faint)]" />
          </Link>
        </li>
      ))}
      {hits.slice(0, 40).map(({ t, title, i }) => (
        <li key={`${t.id}-${i}`}>
          <Link
            href={testHref(t)}
            className="flex items-center gap-3 py-4 outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
          >
            <span className="min-w-0 flex-1">
              <span className="mp-h3 block">
                <Highlight text={prettyTitle(title)} q={q} />
              </span>
              <span className="text-[14px] text-[var(--mp-muted)]">
                {bookName(t.volume, volumes)}, Test {t.testNo}, Passage {i + 1}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--mp-faint)]" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-[3px] bg-[#ffe066] text-inherit">
        {text.slice(i, i + q.length)}
      </mark>
      {text.slice(i + q.length)}
    </>
  );
}
