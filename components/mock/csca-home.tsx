"use client";

import { HUES, MpPage, MpSection, Rise } from "@/components/mp/kit";
import { useAuthUid } from "@/hooks/use-auth-uid";
import { getMockResults } from "@/lib/mock/client";
import type { SavedMockResult } from "@/lib/mock/types";
import { Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TOPIC_HUES } from "./mock-results";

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

  const best = results.length ? Math.max(...results.map((r) => r.score)) : null;

  return (
    <MpPage>
      <Rise as="header" className="mb-10 flex items-end justify-between gap-6 md:mb-14">
        <div className="min-w-0 max-w-[44rem]">
          <p className="mp-eyebrow mb-3" style={{ color: HUES.purple.c }}>
            CSCA Mathematics
          </p>
          <h1 className="mp-display">Get ready for the CSCA.</h1>
          <p className="mp-lede mt-4 max-w-[34rem]">
            A full practice test in English. {count} questions, {minutes} minutes, and your score
            the moment you finish.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-2">
            <Link href="/csca/math-mock-1" className="mp-btn mp-btn--ink mp-press">
              <Play className="h-4 w-4" fill="currentColor" />
              Take Mock 1
            </Link>
          </div>
        </div>
        <img
          src="/character/teacher.png"
          alt=""
          className="pointer-events-none hidden w-[190px] shrink-0 select-none object-contain lg:block"
        />
      </Rise>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {topics.map((t, i) => {
          const hue = HUES[TOPIC_HUES[i % TOPIC_HUES.length]];
          return (
            <Rise key={t.name} className="mp-card flex flex-col">
              <h2 className="text-[14px] font-semibold tracking-[-0.01em]" style={{ color: hue.d }}>
                {t.name}
              </h2>
              <p className="mt-10 flex items-baseline gap-1.5">
                <span className="mp-num text-[52px]">{t.total}</span>
                <span className="text-[15px] font-medium text-[var(--mp-muted)]">questions</span>
              </p>
            </Rise>
          );
        })}
      </div>
      <Rise>
        <p className="mt-4 max-w-[44rem] text-[14px] leading-relaxed text-[var(--mp-muted)]">
          Written by Mori Prep, not taken from a past paper. The number of questions on each topic is
          our own estimate.
        </p>
      </Rise>

      {error && (
        <p role="alert" className="mt-8 text-[15px] font-medium" style={{ color: HUES.orange.d }}>
          We couldn&apos;t load your past scores.
        </p>
      )}
      {best !== null && (
        <MpSection title="Your scores." sub={`Your best is ${best} of ${count}.`}>
          <ul className="overflow-hidden rounded-[22px] shadow-[0_0_0_1px_var(--mp-line)]">
            {results.map((r) => (
              <li key={r.id} className="flex items-baseline justify-between gap-4 border-t border-[var(--mp-line)] px-5 py-4 text-[15px] first:border-t-0">
                <span className="text-[var(--mp-muted)]">
                  {new Date(r.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric" })}
                </span>
                <span className="font-semibold tabular-nums">
                  {r.score}
                  <span className="text-[var(--mp-muted)]">/{r.total}</span>
                </span>
              </li>
            ))}
          </ul>
        </MpSection>
      )}
    </MpPage>
  );
}
