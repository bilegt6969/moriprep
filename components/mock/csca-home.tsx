"use client";

import { useAuthUid } from "@/hooks/use-auth-uid";
import { getMockResults } from "@/lib/mock/client";
import type { SavedMockResult } from "@/lib/mock/types";
import Link from "next/link";
import { useEffect, useState } from "react";
import "./mock.css";

/** One blue, from deep to light, so the bar reads as parts of one paper. */
const SHADES = ["#0a4a8f", "#0071e3", "#5aa9f5", "#a9d2fa"];

export function CscaHome({
  testId,
  count,
  minutes,
  topics,
}: {
  testId: string;
  count: number;
  minutes: number;
  topics: { name: string; total: number }[];
}) {
  const { uid } = useAuthUid();
  const [results, setResults] = useState<SavedMockResult[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    setResults([]);
    setError(false);
    if (!uid) return;
    let active = true;
    getMockResults()
      .then((all) => active && setResults(all.filter((r) => r.testId === testId)))
      .catch(() => active && setError(true));
    return () => {
      active = false;
    };
  }, [uid, testId]);

  return (
    <main className="mk mx-auto w-full max-w-[860px] pb-24 font-sans">
      <section className="px-2 pb-16 pt-12 text-center sm:pb-20 sm:pt-20">
        <h1 className="mk-title">CSCA Mathematics</h1>
        <p className="mk-lede mx-auto mt-5 max-w-[32rem]">
          A full practice test in English. {count} questions, {minutes} minutes, and your score the
          moment you finish.
        </p>
        <Link href="/csca/math-mock-1" className="mk-btn mk-btn--fill mk-press mt-9">
          Take Mock 1
        </Link>
      </section>

      <section aria-labelledby="mk-inside" className="rounded-[32px] bg-[var(--mk-mist)] p-7 sm:p-11">
        <h2 id="mk-inside" className="mk-h2">What&apos;s on it</h2>
        <div aria-hidden="true" className="mt-8 flex h-14 gap-1 overflow-hidden rounded-2xl">
          {topics.map((t, i) => (
            <span key={t.name} style={{ flexGrow: t.total, flexBasis: 0, background: SHADES[i % SHADES.length] }} />
          ))}
        </div>
        <ul className="mt-8 grid gap-x-10 gap-y-5 sm:grid-cols-2">
          {topics.map((t, i) => (
            <li key={t.name} className="flex items-center gap-3 text-[17px] tracking-[-0.015em]">
              <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ background: SHADES[i % SHADES.length] }} />
              <span className="flex-1 font-medium">{t.name}</span>
              <span className="tabular-nums text-[var(--mk-2)]">{t.total}</span>
            </li>
          ))}
        </ul>
        <p className="mt-9 max-w-[38rem] text-[15px] leading-[1.47] text-[var(--mk-2)]">
          Written by Mori Prep, not taken from a past paper. The number of questions on each topic is
          our own estimate.
        </p>
      </section>

      {error && (
        <p role="alert" className="mt-8 text-center text-[17px] text-[var(--mk-red)]">
          We couldn&apos;t load your past scores.
        </p>
      )}
      {results.length > 0 && (
        <section aria-labelledby="mk-scores" className="mt-4 rounded-[32px] bg-[var(--mk-mist)] p-7 sm:p-11">
          <h2 id="mk-scores" className="mk-h2">Your scores</h2>
          <ul className="mt-5">
            {results.map((r) => (
              <li key={r.id} className="flex items-baseline justify-between gap-4 border-t border-[var(--mk-line)] py-4 text-[17px] first:border-t-0">
                <span className="text-[var(--mk-2)]">
                  {new Date(r.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric" })}
                </span>
                <span className="text-[1.375rem] font-semibold tabular-nums tracking-[-0.02em]">
                  {r.score}
                  <span className="text-[17px] font-normal text-[var(--mk-2)]"> of {r.total}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
