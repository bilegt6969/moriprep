"use client";

import { motion } from "framer-motion";
import {
  BarChart3,
  BookOpenCheck,
  GraduationCap,
  HeartHandshake,
  Library,
  Target,
} from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { ReadAlongHeading } from "../SendReceiveSwap";
import { PhoneFrame, PhoneTile } from "./PhoneFrame";
import { HUES, LearnDemo, PracticeDemo, ReviewDemo } from "./PhoneDemos";

const PHONES: {
  key: keyof typeof HUES;
  label: string;
  hint: string;
  demo: ReactNode;
}[] = [
  { key: "practice", label: "Practice", hint: "Tap an answer", demo: <PracticeDemo /> },
  { key: "learn", label: "Learn", hint: "Switch tracks", demo: <LearnDemo /> },
  { key: "review", label: "Review", hint: "Your weak spots, in red", demo: <ReviewDemo /> },
];

const FEATURES: {
  title: string;
  body: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  hue: string;
}[] = [
  {
    title: "Official question bank",
    body: "College Board DSAT questions across every Reading, Writing, and Math domain.",
    icon: BookOpenCheck,
    hue: HUES.practice,
  },
  {
    title: "Analytics that explain",
    body: "Accuracy by domain, pacing, and streaks, so you know what to study next.",
    icon: BarChart3,
    hue: HUES.review,
  },
  {
    title: "Open lessons",
    body: "Strategy lessons written for Mongolian students. No private tutor needed.",
    icon: GraduationCap,
    hue: HUES.learn,
  },
  {
    title: "Built to the real format",
    body: "Multi-stage adaptive structure and College Board domain blueprints.",
    icon: Target,
    hue: HUES.practice,
  },
  {
    title: "Free, permanently",
    body: "A non-profit Bytecode initiative. No subscriptions, paywalls, or ads.",
    icon: HeartHandshake,
    hue: "#f0509a",
  },
  {
    title: "Resource library",
    body: "Prep books, formula sheets, and guides that work on any device.",
    icon: Library,
    hue: HUES.learn,
  },
];

export function PracticeLearnReview() {
  return (
    <section className="lp-container" aria-labelledby="plr-heading">
      <div className="lp-section lp-hairline">
        <h2
          id="plr-heading"
          className="lp-title"
          aria-label="Practice, learn, review. All in one place."
        >
          <ReadAlongHeading />
        </h2>

        {/* Phones: swipeable on mobile, three up on desktop */}
        <div className="-mx-[clamp(1.25rem,4vw,2.5rem)] mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-px-[clamp(1.25rem,4vw,2.5rem)] px-[clamp(1.25rem,4vw,2.5rem)] pb-2 [scrollbar-width:none] md:mx-0 md:mt-12 md:grid md:snap-none md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden">
          {PHONES.map((phone) => (
            <div
              key={phone.key}
              className="w-[19.5rem] shrink-0 snap-start md:w-auto"
            >
              <PhoneTile>
                <PhoneFrame label={`${phone.label} demo`}>{phone.demo}</PhoneFrame>
              </PhoneTile>
              <div className="mt-4 flex items-baseline justify-between gap-3 px-1">
                <p
                  className="flex items-center gap-2 text-[0.9375rem] font-medium tracking-[-0.01em]"
                  style={{ color: HUES[phone.key] }}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ background: HUES[phone.key] }}
                  />
                  {phone.label}
                </p>
                <p className="text-[0.8125rem] text-[#8a8580]">{phone.hint}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Six feature notes */}
        <motion.ul
          className="mt-[clamp(3.5rem,7vw,5.5rem)] grid grid-cols-1 gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-12"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.05 } },
          }}
        >
          {FEATURES.map(({ title, body, icon: Icon, hue }) => (
            <motion.li
              key={title}
              className="flex gap-4"
              variants={{
                hidden: { opacity: 0, y: 8 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { type: "spring", bounce: 0, duration: 0.6 },
                },
              }}
            >
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-[0.7rem]"
                style={{ background: `${hue}14`, color: hue }}
                aria-hidden="true"
              >
                <Icon className="h-[1.125rem] w-[1.125rem]" strokeWidth={2.2} />
              </span>
              <div>
                <h3 className="lp-h3 text-[1.0625rem]">{title}</h3>
                <p className="lp-body mt-1 max-w-[34ch]">{body}</p>
              </div>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
