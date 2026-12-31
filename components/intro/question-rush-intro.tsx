"use client";

import { displayDomain, SKILL_MAP, type LessonSection } from "@/lib/lessons";
import type { MockQuestion } from "@/lib/mock/types";
import {
  BANK_COUNTS,
  BANK_TOTAL,
  MATH_TOTAL,
  RW_TOTAL,
} from "@/lib/public-intro";
import { MpIcon, SECTION_HUE } from "components/mp/kit";
import { BookOpen, Calculator } from "lucide-react";
import {
  IntroEnd,
  IntroHero,
  IntroPage,
  IntroSection,
  Questions,
  SampleQuestions,
  Steps,
} from "./intro-parts";

const NEXT = "/question-rush";
const format = (n: number) => n.toLocaleString("en-US");

function SectionCard({
  section,
  title,
  total,
  icon,
}: {
  section: LessonSection;
  title: string;
  total: number;
  icon: typeof BookOpen;
}) {
  const counts: Record<string, number> = BANK_COUNTS[section];
  return (
    <div className="mp-card">
      <div className="flex items-center gap-3">
        <MpIcon icon={icon} hue={SECTION_HUE[section]} size={40} />
        <h3 className="text-[22px] font-semibold tracking-[-0.03em]">{title}</h3>
      </div>
      <p className="mt-8 flex items-baseline gap-2">
        <span className="mp-num text-[56px] md:text-[64px]">{format(total)}</span>
        <span className="text-[15px] font-medium text-[var(--mp-muted)]">questions</span>
      </p>
      <ul className="mp-list mt-6">
        {SKILL_MAP[section].map(({ domain, skills }) => (
          <li key={domain} className="py-3.5">
            <div className="flex items-baseline justify-between gap-4 text-[15px] font-semibold">
              <h4>{displayDomain(domain)}</h4>
              <span className="tabular-nums">{format(counts[domain])}</span>
            </div>
            <p className="mt-1 text-[14px] leading-normal text-[var(--mp-muted)]">
              {skills.join(" · ")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function QuestionRushIntro({ samples }: { samples: MockQuestion[] }) {
  return (
    <IntroPage>
      <IntroHero
        eyebrow="Question Rush"
        hue="orange"
        title="Practice every skill on the Digital SAT."
        lede={`${format(BANK_TOTAL)} practice questions from the College Board question bank, sorted by skill and difficulty. Every one has an explanation. All free.`}
        art="/character/student.png"
        next={NEXT}
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SectionCard section="rw" title="Reading & Writing" total={RW_TOTAL} icon={BookOpen} />
        <SectionCard section="math" title="Math" total={MATH_TOTAL} icon={Calculator} />
      </div>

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
              title: "Pick what to practice",
              body: "Choose a section, a topic or one skill, then Easy, Medium or Hard. Or take the Daily Mix: 20 questions, 10 from each section.",
            },
            {
              title: "Answer and find out why",
              body: "Check your answer right away and read the explanation. Math questions come with the Desmos calculator.",
            },
            {
              title: "Go back to what you missed",
              body: "Missed questions are saved to your Mistakes page, so you can try them again.",
            },
          ]}
        />
      </IntroSection>

      <IntroSection title="Good to know.">
        <Questions
          items={[
            {
              q: "Is Question Rush free?",
              a: "Yes. Every question and explanation is free, with no trial and no paid plan.",
            },
            {
              q: "Why do I need an account?",
              a: "It saves your answers, mistakes and progress. You can try 5 questions first without one.",
            },
            {
              q: "Can I take a full test instead?",
              a: "Yes. Practice Test runs timed modules like test day, also free.",
            },
          ]}
        />
      </IntroSection>

      <IntroEnd title="Start with one question." next={NEXT} />
    </IntroPage>
  );
}
