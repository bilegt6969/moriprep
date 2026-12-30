"use client";

import AnswerChoices from "@/components/dsat/question-rush/AnswerChoices";
import { HUES, MpBar, MpPage, MpRing, MpSection, Rise } from "@/components/mp/kit";
import { ShareCardButton } from "@/components/share/share-card-button";
import { type MockResult, type PublicMockTest } from "@/lib/mock/types";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./mock.css";
import { MathLine } from "./math-line";
import { Sheet } from "./sheet";

const NONE: ReadonlySet<string> = new Set();

/** Same order as on the CSCA page, so a topic keeps its colour. */
export const TOPIC_HUES = ["purple", "blue", "green", "orange"] as const;

export function MockResults({
  test,
  result,
  saved,
  uid,
  homeHref,
  onAgain,
}: {
  test: PublicMockTest;
  result: MockResult;
  saved: boolean;
  uid: string | null;
  homeHref: string;
  onAgain: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  const trial = test.durationMin === null;
  const next = encodeURIComponent(trial ? "/try" : `/csca/${test.id.replace(/^csca-/, "")}`);
  const q = test.questions[at];
  const r = result.questions[at];

  const pct = result.score / result.total;
  const hue = pct >= 0.7 ? "green" : pct >= 0.5 ? "yellow" : "orange";

  return (
    <div className="min-h-dvh bg-white px-4 sm:px-6">
      <MpPage className="!max-w-[880px] !pt-10 md:!pt-16">
        <Rise as="header" className="flex items-end justify-between gap-6">
          <div>
            <p className="mp-eyebrow mb-3" style={{ color: HUES.purple.c }}>
              {test.title}
            </p>
            <h1 ref={heading} tabIndex={-1} className="mp-display outline-none">
              {result.score} of {result.total} correct.
            </h1>
            {uid ? (
              <p role={saved ? undefined : "alert"} className="mp-lede mt-4 max-w-[30rem]">
                {saved ? "Saved to your account." : "We couldn't save this score. Refresh the page to try again."}
              </p>
            ) : (
              <p className="mp-lede mt-4 max-w-[30rem]">
                Sign up free and this score will be waiting in your account.
              </p>
            )}
            <div className="mt-7 flex flex-wrap items-center gap-2">
              {uid ? (
                <Link href={homeHref} className="mp-btn mp-btn--ink mp-press">
                  Done
                </Link>
              ) : (
                <>
                  <Link href={`/signup?next=${next}`} className="mp-btn mp-btn--ink mp-press">
                    Sign up to save it
                  </Link>
                  <Link href={`/sign-in?next=${next}`} className="mp-btn mp-btn--soft mp-press">
                    I have an account
                  </Link>
                </>
              )}
              <ShareCardButton
                className="mp-btn mp-btn--soft mp-press"
                card={{
                  label: trial ? "SAT practice" : "CSCA Mathematics",
                  big: String(result.score),
                  line: `of ${result.total} correct`,
                  progress: pct,
                  color: HUES[hue].c,
                  fileName: `moriprep-${test.id}`,
                }}
              >
                Share
              </ShareCardButton>
              <button type="button" onClick={onAgain} className="mp-btn mp-btn--soft mp-press">
                Start again
              </button>
            </div>
          </div>
          <Image src="/character/yoga-horse.png" alt="" width={190} height={190} className="pointer-events-none hidden w-[170px] shrink-0 select-none md:block" />
        </Rise>

        <Rise className={`mt-10 grid gap-4 ${trial ? "" : "md:grid-cols-12"}`}>
          <div className={`mp-card grid place-items-center !py-8 ${trial ? "" : "md:col-span-5"}`}>
            <MpRing value={pct} hue={hue} size={168} stroke={16}>
              <div>
                <span className="mp-num block text-[36px]">{Math.round(pct * 100)}%</span>
                <span className="mt-1 block text-[12px] text-[var(--mp-muted)]">correct</span>
              </div>
            </MpRing>
          </div>
          {!trial && (
            <ul className="mp-card flex flex-col justify-center gap-5 md:col-span-7">
              {result.groups.map((g, i) => (
                <li key={g.name}>
                  <div className="mb-2 flex items-baseline justify-between gap-4 text-[15px] font-semibold tracking-[-0.01em]">
                    <span>{g.name}</span>
                    <span className="tabular-nums">
                      {g.score}
                      <span className="text-[var(--mp-muted)]">/{g.total}</span>
                    </span>
                  </div>
                  <MpBar value={g.score / g.total} hue={TOPIC_HUES[i % TOPIC_HUES.length]} delay={0.2 + i * 0.08} />
                </li>
              ))}
            </ul>
          )}
        </Rise>

        <MpSection title="Your answers." sub="Tap a number to see the question.">
          <ol className={`grid gap-2 ${result.total > 10 ? "grid-cols-6 sm:grid-cols-8 md:grid-cols-12" : "max-w-[420px] grid-cols-5"}`}>
            {result.questions.map((item, i) => (
              <li key={item.number}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={`Question ${item.number}, ${item.isCorrect ? "correct" : "missed"}`}
                  onClick={() => {
                    setAt(i);
                    setOpen(true);
                  }}
                  className="mock-cell mp-press !content-center gap-1"
                  style={{
                    background: item.isCorrect ? HUES.green.t : HUES.orange.t,
                    color: item.isCorrect ? HUES.green.d : HUES.orange.d,
                  }}
                >
                  {item.number}
                  {item.isCorrect ? <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} /> : <X aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} />}
                </button>
              </li>
            ))}
          </ol>
        </MpSection>
      </MpPage>

      <Sheet open={open} onClose={() => setOpen(false)} title={`Question ${q.number}`}>
        <p className="mock-math whitespace-pre-line font-serif text-[18px] leading-[1.6]">
          <MathLine text={q.question} />
        </p>
        <div className="mt-5">
          <AnswerChoices
            choices={q.choices}
            correctAnswer={r.correct}
            // A blank still shows the right answer.
            selectedAnswer={r.chosen ?? "-"}
            highlightedAnswer=""
            eliminatedChoices={NONE}
            wrongAnswers={NONE}
            showExplanation
            isCrossOutMode={false}
            lockOnAnswer
            revealCorrectAnswer
            onAnswerHighlight={() => {}}
            onAnswerSubmit={() => {}}
            renderChoice={(_, value) => (
              <span className="mock-math min-w-0">
                <MathLine text={value} />
              </span>
            )}
          />
        </div>
        {!r.chosen && <p className="mt-4 text-[14px] text-[var(--mp-muted)]">You left this one blank.</p>}
        <div className="mt-6 flex items-center justify-between">
          <button type="button" aria-label="Previous question" disabled={at === 0} onClick={() => setAt(at - 1)} className="mp-btn mp-btn--soft mp-press !w-[46px] !px-0">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          </button>
          <button type="button" disabled={at === result.total - 1} onClick={() => setAt(at + 1)} className="mp-btn mp-btn--ink mp-press">
            Next <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </Sheet>
    </div>
  );
}
