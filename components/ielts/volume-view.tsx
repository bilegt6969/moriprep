"use client";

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
import "components/mp/mp.css";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  draftMinutesLeft,
  formatBand,
  MODULE_META,
  passageTitles,
  testHref,
  volumeHref,
} from "./module-meta";

const ABOUT: Record<IeltsModule, (n: number) => string> = {
  reading: (n) =>
    `${n === 1 ? "One Academic Reading test" : `${n} Academic Reading tests`}. Each has three passages, 40 questions and 60 minutes, and is banded with the official table the moment you submit.`,
  listening: () =>
    "Four parts and their questions. Play each recording and answer as you go, as on test day.",
  writing: () =>
    "Task 1 and Task 2 under one clock, with a live word count. Afterwards you rate your work on the four official criteria.",
};

const joinAnd = (xs: string[]) =>
  xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;

/** A book: what's in it, where you are, and the tests as a list. */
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
  const { uid, ready } = useAuthUid();
  const [last, setLast] = useState<Map<string, IeltsAttempt>>(new Map());
  const [drafts, setDrafts] = useState<Map<string, IeltsDraft>>(new Map());
  const meta = MODULE_META[module];
  const hue = HUES[meta.hue];

  useEffect(() => {
    if (!ready) return;
    setLast(latestAttempts(loadIeltsAttempts(uid)));
    const d = new Map<string, IeltsDraft>();
    for (const t of tests) {
      const draft = loadDraft(t.id, uid);
      if (draft) d.set(t.id, draft);
    }
    setDrafts(d);
  }, [ready, uid, tests]);

  const inProgress = tests.find((t) => drafts.has(t.id));
  const next = inProgress ?? tests.find((t) => !last.has(t.id)) ?? tests[0];
  const primary = inProgress
    ? `Resume Test ${inProgress.testNo}`
    : last.has(next.id)
      ? `Take Test ${next.testNo} again`
      : `Start Test ${next.testNo}`;
  const bands = tests
    .map((t) => last.get(t.id))
    .map((a) => (a ? attemptBand(a) : null))
    .filter((b): b is number => b !== null);
  const best = bands.length ? Math.max(...bands) : null;
  const doneCount = tests.filter((t) => last.has(t.id)).length;

  return (
    <MpPage>
      <Rise>
        <Link
          href="/ielts"
          className="mp-press -ml-1 inline-flex items-center gap-0.5 rounded-full py-1 pr-2 text-[14px] font-medium text-[var(--mp-muted)] [@media(hover:hover)]:hover:text-[var(--mp-ink)]"
        >
          <ChevronLeft className="h-4 w-4" />
          All IELTS tests
        </Link>
      </Rise>

      <Rise as="header" className="mb-10 mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-6 md:mb-12">
        <div className="min-w-0 max-w-[42rem]">
          <p className="mp-eyebrow mb-3" style={{ color: hue.d }}>
            {meta.label}
          </p>
          <h1 className="mp-display">{volume.title}</h1>
          <p className="mp-lede mt-4 max-w-[36rem]">{ABOUT[module](tests.length)}</p>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Link href={testHref(next)} className="mp-btn mp-btn--ink mp-press">
              {primary}
            </Link>
          </div>
        </div>
        {(doneCount > 0 || best !== null) && (
          <dl className="flex gap-8">
            <div>
              <dt className="text-[13px] font-medium text-[var(--mp-muted)]">Done</dt>
              <dd className="mp-num mt-1 text-[34px] leading-none">
                {doneCount}
                <span className="text-[18px] text-[var(--mp-muted)]"> of {tests.length}</span>
              </dd>
            </div>
            {best !== null && (
              <div>
                <dt className="text-[13px] font-medium text-[var(--mp-muted)]">Best band</dt>
                <dd className="mp-num mt-1 text-[34px] leading-none" style={{ color: hue.d }}>
                  {formatBand(best)}
                </dd>
              </div>
            )}
          </dl>
        )}
      </Rise>

      <Rise as="section" aria-label="Tests">
        <ul className="divide-y divide-[var(--mp-line)] border-y border-[var(--mp-line)]">
          {tests.map((t) => {
            const a = last.get(t.id);
            const d = drafts.get(t.id);
            const band = a ? attemptBand(a) : null;
            const passages = passageTitles(t.sectionTitles);
            const status = d
              ? `${draftMinutesLeft(d, t.durationMin)} min left`
              : a
                ? band !== null
                  ? `Band ${formatBand(band)}`
                  : typeof a.score === "number"
                    ? `${a.score} of ${a.total}`
                    : "Written"
                : `${t.durationMin} min`;
            return (
              <li key={t.id}>
                <Link
                  href={testHref(t)}
                  className="group flex items-center gap-4 py-5 outline-none focus-visible:rounded-[14px] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] sm:gap-6"
                >
                  <span className="mp-num w-[4.5rem] shrink-0 text-[15px] text-[var(--mp-muted)]">
                    Test {t.testNo}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="mp-h3 block truncate">
                      {passages[0] ?? t.title}
                    </span>
                    {passages.length > 1 && (
                      <span className="mt-0.5 block text-[14px] leading-snug text-[var(--mp-muted)] sm:truncate">
                        Also {joinAnd(passages.slice(1))}
                      </span>
                    )}
                  </span>
                  <span
                    className="hidden shrink-0 text-[13.5px] font-medium tabular-nums sm:inline"
                    style={{ color: band !== null ? hue.d : "var(--mp-muted)" }}
                  >
                    {status}
                  </span>
                  <span className="mp-btn mp-btn--soft mp-btn--sm shrink-0 transition-colors group-hover:bg-[#ececef]">
                    {d ? "Resume" : a ? "Open" : "Start"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {volume.attribution && (
          <p className="mt-5 max-w-[70ch] text-[13px] leading-relaxed text-[var(--mp-muted)]">
            {volume.attribution}
          </p>
        )}
      </Rise>

      {others.length > 0 && (
        <MpSection title="Other books">
          <ul className="flex flex-wrap gap-2">
            {others.map((v) => (
              <li key={v.number}>
                <Link
                  href={volumeHref(v)}
                  className="mp-press inline-flex h-10 items-center rounded-full bg-[var(--mp-panel)] px-4 text-[14px] font-semibold tabular-nums transition-colors [@media(hover:hover)]:hover:bg-[#ececef]"
                >
                  {v.series === "original" ? "Originals" : `Book ${v.number}`}
                </Link>
              </li>
            ))}
          </ul>
        </MpSection>
      )}
    </MpPage>
  );
}
