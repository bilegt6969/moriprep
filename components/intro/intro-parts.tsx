"use client";

import type { MockQuestion } from "@/lib/mock/types";
import { MathLine } from "components/mock/math-line";
import { HUES, type Hue } from "components/mp/kit";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export function IntroPage({ children }: { children: ReactNode }) {
  return (
    <div className="public-intro mp mx-auto w-full max-w-[1120px] pb-20 pt-2 font-sans antialiased md:pt-6">
      {children}
    </div>
  );
}

export function StartButtons({
  next,
  onPanel = false,
}: {
  next: string;
  onPanel?: boolean;
}) {
  const query = `?next=${encodeURIComponent(next)}`;
  return (
    <div className="mt-7 flex flex-wrap items-center gap-2">
      <Link href={`/signup${query}`} className="mp-btn mp-btn--ink mp-press">
        Start free
      </Link>
      <Link
        href={`/sign-in${query}`}
        className={`mp-btn mp-press ${onPanel ? "mp-btn--white" : "mp-btn--soft"}`}
      >
        Sign in
      </Link>
    </div>
  );
}

export function IntroHero({
  eyebrow,
  hue,
  title,
  lede,
  art,
  next,
}: {
  eyebrow: string;
  hue: Hue;
  title: string;
  lede: string;
  art: string;
  next: string;
}) {
  return (
    <header className="mb-10 flex items-end justify-between gap-6 md:mb-14">
      <div className="min-w-0 max-w-[44rem]">
        <p className="mp-eyebrow mb-3" style={{ color: HUES[hue].c }}>
          {eyebrow}
        </p>
        <h1 className="mp-display">{title}</h1>
        <p className="mp-lede mt-4 max-w-[34rem]">{lede}</p>
        <StartButtons next={next} />
      </div>
      <Image
        src={art}
        alt=""
        width={170}
        height={170}
        priority
        className="pointer-events-none hidden h-auto w-[170px] shrink-0 select-none object-contain lg:block"
      />
    </header>
  );
}

export function IntroSection({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-14 md:mt-20">
      <h2 className="mp-h2">{title}</h2>
      {sub && <p className="mp-lede mt-1.5 max-w-[40rem]">{sub}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Real sample questions. They are answered and marked at /try. */
export function SampleQuestions({ questions }: { questions: MockQuestion[] }) {
  return (
    <>
      <ol className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {questions.map((q) => (
          <li key={q.number} className="mp-card flex flex-col">
            <h3 className="text-[14px] font-semibold text-[var(--mp-muted)]">
              {q.topic}
            </h3>
            <div className="mt-3 space-y-3 font-serif text-[17px] leading-[1.55]">
              {q.question.split("\n\n").map((line) => (
                <p key={line}>
                  <MathLine text={line} />
                </p>
              ))}
            </div>
            <ul className="mp-list mt-5 font-serif text-[16px]">
              {Object.entries(q.choices).map(([key, text]) => (
                <li key={key} className="flex gap-3 py-2.5">
                  <span className="w-4 shrink-0 font-sans text-[14px] font-semibold leading-6 text-[var(--mp-muted)]">
                    {key}
                  </span>
                  <span>
                    <MathLine text={text} />
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <Link href="/try" className="mp-btn mp-btn--soft mp-press mt-5">
        Answer 5 questions, no account
      </Link>
    </>
  );
}

export function Steps({ steps }: { steps: { title: string; body: string }[] }) {
  return (
    <ol className="grid grid-cols-1 gap-x-8 md:grid-cols-3">
      {steps.map((step) => (
        <li key={step.title} className="border-t border-[var(--mp-line)] py-5">
          <h3 className="mp-h3">{step.title}</h3>
          <p className="mt-1.5 text-[15px] leading-normal text-[var(--mp-muted)]">
            {step.body}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function Questions({ items }: { items: { q: string; a: string }[] }) {
  return (
    <dl className="mp-list">
      {items.map(({ q, a }) => (
        <div key={q} className="grid gap-x-8 gap-y-1.5 py-5 md:grid-cols-2">
          <dt className="mp-h3">{q}</dt>
          <dd className="text-[15px] leading-normal text-[var(--mp-muted)]">{a}</dd>
        </div>
      ))}
    </dl>
  );
}

export function IntroEnd({ title, next }: { title: string; next: string }) {
  return (
    <>
      <section className="mp-card mt-14 !px-6 !py-12 text-center md:mt-20">
        <h2 className="mp-h2">{title}</h2>
        <div className="flex justify-center">
          <StartButtons next={next} onPanel />
        </div>
      </section>
      <p className="mt-6 text-[13px] leading-normal text-[var(--mp-muted)]">
        SAT is a trademark of the College Board, which is not affiliated with
        and does not endorse Mori Prep.
      </p>
    </>
  );
}
