"use client";

import { auth } from "@/lib/firebase";
import {
  deleteAttempt,
  loadAttempts,
  pct,
  summarize,
  type TestAttempt,
} from "@/lib/test-attempts";
import { onAuthStateChanged } from "firebase/auth";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function PreviousAttempts() {
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);

  useEffect(() => {
    if (!auth) {
      setAttempts(loadAttempts(null));
      return;
    }
    return onAuthStateChanged(auth, (u) => {
      setUid(u?.uid ?? null);
      setAttempts(loadAttempts(u?.uid));
    });
  }, []);

  if (attempts.length === 0) return null;

  return (
    <section aria-labelledby="previous-attempts">
      <h2
        id="previous-attempts"
        className="mp-h2"
      >
        Previous attempts
      </h2>
      <p className="mp-lede mt-1.5 mb-5 !text-[15px]">
        Open an attempt to see your full analysis and review every question.
      </p>

      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
        {attempts.map((a) => {
          const s = summarize(a);
          const rw = s.sections["Reading and Writing"];
          const math = s.sections.Math;
          const d = new Date(a.date);
          return (
            <li key={a.id} className="relative">
              <button
                type="button"
                onClick={() => router.push(`/practice-test?attempt=${a.id}`)}
                className="mp-card mp-press group flex w-full flex-col text-left transition-colors hover:bg-[#efeff2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-ink)]"
              >
                <p className="text-[14px] font-medium text-[var(--mp-muted)]">
                  {d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                </p>
                <h3 className="mt-1 pr-8 text-[20px] font-semibold tracking-[-0.03em]">{a.testName}</h3>

                <p className="mp-num mt-6 text-[56px]">
                  {pct(s.overall)}
                  <span className="text-[24px] text-[var(--mp-muted)]">%</span>
                </p>
                <p className="mt-1 text-[14px] text-[var(--mp-muted)]">
                  {s.overall.correct} of {s.overall.total} correct
                </p>

                <div className="mt-5 space-y-3">
                  {[
                    { label: "Reading and Writing", t: rw, c: "#2fbf71" },
                    { label: "Math", t: math, c: "#3784f4" },
                  ]
                    .filter((r) => r.t.total > 0)
                    .map((r) => (
                      <div key={r.label}>
                        <div className="mb-1.5 flex justify-between text-[13px] font-medium">
                          <span>{r.label}</span>
                          <span className="tabular-nums">{pct(r.t)}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.07]">
                          <div className="h-full rounded-full" style={{ width: `${pct(r.t)}%`, backgroundColor: r.c }} />
                        </div>
                      </div>
                    ))}
                </div>

                <span className="mp-btn mp-btn--white mp-btn--sm mt-6 self-start">View analysis</span>
              </button>

              <button
                type="button"
                aria-label="Delete attempt"
                onClick={() => {
                  if (!confirm("Delete this attempt? This can't be undone.")) return;
                  deleteAttempt(a.id, uid);
                  setAttempts(loadAttempts(uid));
                }}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-[var(--mp-muted)] transition-colors hover:bg-black/5 hover:text-[#c2410c]"
              >
                <Trash2 size={16} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
