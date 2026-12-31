"use client";

import type { MockQuestion } from "@/lib/mock/types";
import { HUES, SECTION_HUE } from "components/mp/kit";
import {
  IntroEnd,
  IntroHero,
  IntroPage,
  IntroSection,
  Questions,
  SampleQuestions,
  Steps,
} from "./intro-parts";

const NEXT = "/practice-test";

// The timings of the full test in app/practice-test/page.tsx.
const MODULES = [
  { section: "rw", name: "Reading and Writing", module: 1, minutes: 32, questions: 27 },
  { section: "rw", name: "Reading and Writing", module: 2, minutes: 32, questions: 27 },
  { section: "math", name: "Math", module: 1, minutes: 35, questions: 22 },
  { section: "math", name: "Math", module: 2, minutes: 35, questions: 22 },
] as const;

export function PracticeTestIntro({ samples }: { samples: MockQuestion[] }) {
  return (
    <IntroPage>
      <IntroHero
        eyebrow="Practice Test"
        hue="purple"
        title="Take a full Digital SAT practice test, free."
        lede="98 questions in four timed modules, laid out like test day. When you finish, you see which skills to work on next."
        art="/character/yoga-horse.png"
        next={NEXT}
      />

      <section className="mp-card" aria-labelledby="modules-heading">
        <h2 id="modules-heading" className="text-[22px] font-semibold tracking-[-0.03em]">
          2 hours 14 minutes, four modules
        </h2>
        <div className="mt-6 flex h-2.5 gap-[3px] overflow-hidden rounded-full" aria-hidden="true">
          {MODULES.map((m) => (
            <span
              key={m.section + m.module}
              style={{ flex: m.minutes, background: HUES[SECTION_HUE[m.section]].c }}
            />
          ))}
        </div>
        <ol className="mt-5 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((m) => (
            <li key={m.section + m.module}>
              <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ background: HUES[SECTION_HUE[m.section]].c }}
                />
                {m.name}, module {m.module}
              </h3>
              <p className="mt-1 text-[14px] text-[var(--mp-muted)]">
                {m.questions} questions, {m.minutes} minutes
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-6 max-w-[42rem] text-[15px] leading-normal text-[var(--mp-muted)]">
          The second module of each section gets easier or harder depending on
          how you did in the first, as on the real Digital SAT.
        </p>
      </section>

      <IntroSection
        title="See what the questions look like."
        sub="Two SAT-style samples, written by Mori Prep."
      >
        <SampleQuestions questions={samples} />
      </IntroSection>

      <IntroSection title="How it works.">
        <Steps
          steps={[
            {
              title: "Sit the test",
              body: "The timer runs at the top. Mark questions for review, cross out answers, highlight text and open the Desmos calculator.",
            },
            {
              title: "See how you did",
              body: "Your results show the share you got right by section, topic and difficulty.",
            },
            {
              title: "Work on the gaps",
              body: "Review every question with its correct answer, and get a list of the skills to practice next.",
            },
          ]}
        />
      </IntroSection>

      <IntroSection title="Good to know.">
        <Questions
          items={[
            {
              q: "Is the practice test free?",
              a: "Yes, with no trial and no paid plan. You need a free account so your results can be saved.",
            },
            {
              q: "Do I get a score out of 1600?",
              a: "Not yet. You get the percentage you answered correctly in each section, topic and difficulty.",
            },
            {
              q: "Can I pause?",
              a: "Yes, you can pause the timer. For the closest thing to test day, take it in one sitting.",
            },
          ]}
        />
      </IntroSection>

      <IntroEnd title="Try test day before test day." next={NEXT} />
    </IntroPage>
  );
}
