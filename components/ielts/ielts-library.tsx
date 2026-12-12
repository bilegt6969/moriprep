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
import { ArrowGlyph, CountUp, HUES, MpIcon, MpLaunch, MpPage, MpSection, Rise } from "components/mp/kit";
import {
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  Headphones,
  Languages,
  PenLine,
  Play,
  Search,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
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
  const cambridgeTests = useMemo(
    () =>
      tests
        .filter((t) => t.volume < 100)
        .sort((a, b) => b.volume - a.volume || a.testNo - b.testNo),
    [tests],
  );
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
  const [allBooks, setAllBooks] = useState(false);

  const byModule = (m: IeltsModule) =>
    m === "reading" ? cambridgeTests : tests.filter((t) => t.module === m);
  // The first test not yet done, newest book first; else the newest.
  const nextUp = (m: IeltsModule) => {
    const list = byModule(m);
    return list.find((t) => !progress.last.has(t.id)) ?? list[0] ?? null;
  };
  const readingNext = nextUp("reading");
  const shownBooks = allBooks ? books : books.slice(0, 5);

  return (
    <MpPage>
      <Rise as="header" className="mb-10 flex items-end justify-between gap-6 md:mb-14">
        <div className="min-w-0 max-w-[44rem]">
          <p className="mp-eyebrow mb-3" style={{ color: HUES.teal.c }}>
            IELTS Academic
          </p>
          <h1 className="mp-display">Real papers, marked as you finish.</h1>
          <p className="mp-lede mt-4 max-w-[34rem]">
            {cambridgeTests.length} Reading tests from Cambridge IELTS {range}, timed like
            the exam and banded with the official table. Listening and Writing sets
            we wrote ourselves.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-2">
            {resume ? (
              <Link href={testHref(resume.test)} className="mp-btn mp-btn--ink mp-press">
                <Play className="h-4 w-4" fill="currentColor" />
                Resume {MODULE_META[resume.test.module].label}
              </Link>
            ) : readingNext ? (
              <Link href={testHref(readingNext)} className="mp-btn mp-btn--ink mp-press">
                <Play className="h-4 w-4" fill="currentColor" />
                Start a Reading test
              </Link>
            ) : null}
            <a href="#books" className="mp-btn mp-btn--soft mp-press">
              Browse the books
            </a>
          </div>
        </div>
        <img
          src="/character/student.png"
          alt=""
          className="pointer-events-none hidden w-[170px] shrink-0 select-none object-contain lg:block"
        />
      </Rise>

      {resume && (
        <Rise className="mb-4">
          <Link
            href={testHref(resume.test)}
            className="mp-card mp-press group flex items-center gap-4 !py-5 outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-ink)]"
          >
            <MpIcon icon={MODULE_ICON[resume.test.module]} hue={MODULE_META[resume.test.module].hue} size={40} />
            <div className="min-w-0 flex-1">
              <p className="mp-h3 truncate">{testTitle(resume.test)}</p>
              <p className="mt-0.5 truncate text-[14px] text-[var(--mp-muted)]">
                {bookName(resume.test.volume, volumes)}, Test {resume.test.testNo}.{" "}
                {draftMinutesLeft(resume.draft, resume.test.durationMin)} min left on the clock
              </p>
            </div>
            <span className="mp-btn mp-btn--ink mp-btn--sm shrink-0">Resume</span>
          </Link>
        </Rise>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ModuleCard
          module="reading"
          count={cambridgeTests.length}
          unit="tests"
          blurb="Three passages, 40 questions, 60 minutes. Banded with the official Academic Reading table."
          tests={cambridgeTests}
          progress={progress}
          next={readingNext}
          cta="Start next test"
        />
        <ModuleCard
          module="listening"
          count={byModule("listening").reduce((n, t) => n + t.questionCount, 0)}
          unit="questions"
          blurb="Recordings read aloud by your browser, then answered as you would on the day."
          tests={byModule("listening")}
          progress={progress}
          next={nextUp("listening")}
          cta="Start listening"
        />
        <ModuleCard
          module="writing"
          count={byModule("writing").reduce((n, t) => n + t.sectionCount, 0)}
          unit="tasks"
          blurb="Task 1 and Task 2 under one clock, then rate yourself on the four official criteria."
          tests={byModule("writing")}
          progress={progress}
          next={nextUp("writing")}
          cta="Start writing"
        />
      </div>

      <MpSection
        id="books"
        title="Browse the books."
        sub="Every Cambridge test we could reproduce faithfully, newest first."
        action={
          <label className="flex h-10 w-full items-center gap-2 rounded-full bg-[var(--mp-panel)] px-3.5 text-[var(--mp-muted)] transition-shadow focus-within:ring-2 focus-within:ring-[var(--mp-ink)] sm:w-[280px]">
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
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {shownBooks.map((v) => (
                <BookCard
                  key={v.number}
                  title={v.title}
                  href={volumeHref(v)}
                  tests={cambridgeTests.filter((t) => t.volume === v.number)}
                  progress={progress}
                />
              ))}
              {originals.length > 0 && (
                <BookCard
                  title="Mori Prep Originals"
                  tests={originals}
                  progress={progress}
                />
              )}
            </div>
            {!allBooks && books.length > shownBooks.length && (
              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={() => setAllBooks(true)}
                  className="mp-btn mp-btn--soft mp-press"
                >
                  Show all {books.length} books
                </button>
              </div>
            )}
          </>
        )}
      </MpSection>

      <MpSection title="More ways to practice.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MpLaunch href="/vocabulary" hue="green" icon={Languages} title="Vocabulary" desc="Academic words with meanings and examples, learned a few a day." />
          <MpLaunch href="/question-rush" hue="orange" icon={Zap} title="Question Rush" desc="Digital SAT practice, one skill at a time." />
          <MpLaunch href="/practice-test" hue="purple" icon={ClipboardCheck} title="SAT practice tests" desc="Timed modules, adaptive routing and a scaled score." />
        </div>
      </MpSection>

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

const MODULE_ICON: Record<IeltsModule, LucideIcon> = {
  reading: BookOpen,
  listening: Headphones,
  writing: PenLine,
};

function bookName(volume: number, volumes: IeltsVolume[]) {
  return volumes.find((v) => v.number === volume)?.title ?? `Book ${volume}`;
}

type TestState = "done" | "paused" | "todo";
const stateOf = (t: IeltsTestSummary, progress: Progress): TestState =>
  progress.drafts.has(t.id) ? "paused" : progress.last.has(t.id) ? "done" : "todo";

/** One module, laid out like a Question Rush section card. */
function ModuleCard({
  module,
  count,
  unit,
  blurb,
  tests,
  progress,
  next,
  cta,
}: {
  module: IeltsModule;
  count: number;
  unit: string;
  blurb: string;
  tests: IeltsTestSummary[];
  progress: Progress;
  next: IeltsTestSummary | null;
  cta: string;
}) {
  const meta = MODULE_META[module];
  const h = HUES[meta.hue];
  const states = tests.map((t) => stateOf(t, progress));
  const n = (s: TestState) => states.filter((x) => x === s).length;
  const legend: { key: TestState; label: string; color: string }[] = [
    { key: "done", label: "Done", color: h.c },
    { key: "paused", label: "In progress", color: h.t },
    { key: "todo", label: "To do", color: "rgba(0,0,0,0.08)" },
  ];
  const nextState = next ? stateOf(next, progress) : null;

  return (
    <Rise className="mp-card flex flex-col">
      <div className="flex items-center gap-3">
        <MpIcon icon={MODULE_ICON[module]} hue={meta.hue} size={40} />
        <h2 className="text-[22px] font-semibold tracking-[-0.03em]">{meta.label}</h2>
      </div>
      <div className="mt-8 flex items-baseline gap-2">
        <CountUp value={count} className="mp-num text-[56px] md:text-[64px]" />
        <span className="text-[15px] font-medium text-[var(--mp-muted)]">{unit}</span>
      </div>
      <p className="mt-2 max-w-[32ch] text-[15px] leading-snug text-[var(--mp-muted)]">{blurb}</p>

      {/* One segment per test, filled in as they're done. */}
      <div className="mt-6">
        <div className="flex h-2.5 gap-[3px] overflow-hidden rounded-full" aria-hidden="true">
          {tests.length <= 12
            ? states.map((st, i) => (
                <span
                  key={i}
                  className="h-full flex-1 first:rounded-l-full last:rounded-r-full"
                  style={{ background: legend.find((l) => l.key === st)!.color }}
                />
              ))
            : legend.map((l) =>
                n(l.key) ? (
                  <span
                    key={l.key}
                    className="h-full first:rounded-l-full last:rounded-r-full"
                    style={{ flexGrow: n(l.key), flexBasis: 0, background: l.color }}
                  />
                ) : null,
              )}
        </div>
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[var(--mp-muted)]">
          {legend
            .filter((l) => l.key !== "paused" || n("paused") > 0)
            .map((l) => (
              <li key={l.key} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: l.color === h.t ? h.c : l.color }} />
                {l.label}
                <span className="font-semibold tabular-nums text-[var(--mp-ink)]">{n(l.key)}</span>
              </li>
            ))}
        </ul>
      </div>

      {next && (
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-8">
          <Link href={testHref(next)} className="mp-btn mp-btn--ink mp-press">
            {nextState === "paused" ? "Resume" : cta}
          </Link>
          <span className="text-[13px] text-[var(--mp-muted)]">
            {next.volume < 100 ? `Book ${next.volume}, Test ${next.testNo}` : `${next.durationMin} minutes`}
          </span>
        </div>
      )}
    </Rise>
  );
}

/**
 * A book, laid out like a Question Rush domain: its name on top, then a
 * white list of its tests with where you are on each.
 */
function BookCard({
  title,
  href,
  tests,
  progress,
}: {
  title: string;
  href?: string;
  tests: IeltsTestSummary[];
  progress: Progress;
}) {
  const done = tests.filter((t) => progress.last.has(t.id)).length;
  const head = (
    <>
      <span className="min-w-0">
        <span className="block text-[18px] font-semibold leading-tight tracking-[-0.025em]">{title}</span>
        <span className="mt-1 block text-[13px] text-[var(--mp-muted)]">
          {tests.length} {tests.length === 1 ? "test" : "tests"}
          {done ? `, ${done} done` : ""}
        </span>
      </span>
      {href && (
        <span
          aria-hidden="true"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white transition-transform duration-300 group-hover:translate-x-0.5"
          style={{ color: HUES.teal.c }}
        >
          <ArrowGlyph />
        </span>
      )}
    </>
  );
  return (
    <Rise className="mp-card flex flex-col !p-0">
      {href ? (
        <Link
          href={href}
          className="mp-press group flex items-center justify-between gap-4 rounded-t-[28px] px-6 pb-4 pt-6 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--mp-ink)]"
        >
          {head}
        </Link>
      ) : (
        <div className="flex items-center justify-between gap-4 px-6 pb-4 pt-6">{head}</div>
      )}
      <ul className="mx-3 mb-3 overflow-hidden rounded-[18px] bg-white shadow-[0_0_0_1px_var(--mp-line)]">
        {tests.map((t) => (
          <TestRow key={t.id} test={t} progress={progress} showModule={!href} />
        ))}
      </ul>
    </Rise>
  );
}

function TestRow({
  test,
  progress,
  showModule,
}: {
  test: IeltsTestSummary;
  progress: Progress;
  showModule: boolean;
}) {
  const meta = MODULE_META[test.module];
  const h = HUES[meta.hue];
  const last = progress.last.get(test.id);
  const draft = progress.drafts.get(test.id);
  const band = last ? attemptBand(last) : null;
  const status = draft
    ? `${draftMinutesLeft(draft, test.durationMin)} min left`
    : last
      ? band !== null
        ? `Band ${formatBand(band)}`
        : typeof last.score === "number"
          ? `${last.score} of ${last.total}`
          : "Written"
      : `${test.durationMin} min`;
  return (
    <li className="border-t border-[var(--mp-line)] first:border-t-0">
      <Link
        href={testHref(test)}
        className="flex w-full items-center justify-between gap-4 px-4 py-3 outline-none transition-colors hover:bg-[var(--mp-panel)] focus-visible:bg-[var(--mp-panel)] active:bg-[#ececef]"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full"
            style={
              last && !draft
                ? { background: h.c }
                : draft
                  ? { boxShadow: `inset 0 0 0 2px ${h.c}` }
                  : { boxShadow: "inset 0 0 0 1.5px rgba(0,0,0,0.2)" }
            }
          />
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-medium leading-snug tracking-[-0.01em]">
              {showModule ? `${meta.label}: ` : `Test ${test.testNo}: `}
              {testTitle(test)}
            </span>
          </span>
        </span>
        <span
          className="shrink-0 text-[13px] font-semibold tabular-nums"
          style={{ color: last || draft ? h.d : "var(--mp-muted)" }}
        >
          {status}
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
