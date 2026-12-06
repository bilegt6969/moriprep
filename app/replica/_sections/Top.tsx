"use client";

import BackupButton from "components/BackupButton";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowDownToLine, BookOpen, Check, Repeat2 } from "lucide-react";
import { useRef } from "react";
import { PhoneFrame } from "../../components/landing/PhoneFrame";
import {
  LearnDemo,
  PracticeDemo,
  ReviewDemo,
} from "../../components/landing/PhoneDemos";

const LESSONS_URL = "https://lessons.moriprep.xyz/lessons";

/* -------------------------------------------------------------------------- */
/*  1. Intro                                                                  */
/* -------------------------------------------------------------------------- */

export function Intro() {
  return (
    <section className="fr-intro" aria-labelledby="fr-intro-title">
      <div aria-hidden="true" className="fr-intro__art fr-intro__art--l" />
      <div aria-hidden="true" className="fr-intro__art fr-intro__art--r" />
      <div className="fr-intro__inner">
        <h1 id="fr-intro-title" className="fr-display">
          Your favorite
          <br />
          Digital SAT prep.
        </h1>
        <p className="fr-intro__lede">
          Mongolia’s first open Digital SAT platform. Official questions,
          open lessons, and analytics, all free.
        </p>
        <div className="fr-intro__ctas">
          <a href="/question-rush" className="fr-btn fr-btn--dark">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 12h13M13 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Start Practicing
          </a>
          <a href={LESSONS_URL} className="fr-btn fr-btn--light">
            <BookOpen className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
            Read the Lessons
          </a>
        </div>
        <img
          src="/overview/hero-illustration.avif"
          alt=""
          aria-hidden="true"
          className="fr-intro__art-mobile"
          width={3052}
          height={1190}
        />
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. Explore                                                                */
/* -------------------------------------------------------------------------- */

const EASY_ROWS = [
  {
    title: "Practice",
    desc: "Official College Board questions by domain.",
    color: "#018dff",
    href: "/question-rush",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: "Review",
    desc: "Revisit every question you have answered.",
    color: "#747484",
    href: "/history",
    icon: <Repeat2 className="h-4 w-4" strokeWidth={2.6} />,
  },
  {
    title: "Resources",
    desc: "Prep books, formula sheets, and guides.",
    color: "#34c759",
    href: "/resources",
    icon: <ArrowDownToLine className="h-4 w-4" strokeWidth={2.6} />,
  },
  {
    title: "Lessons",
    badge: "Free",
    desc: "Strategy lessons written for Mongolian students.",
    color: "#f966ac",
    href: LESSONS_URL,
    icon: <BookOpen className="h-4 w-4" strokeWidth={2.4} />,
  },
];

function TimelineCard() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const steps = [
    ["Reading & Writing", "1845 questions"],
    ["Math", "2890 questions"],
    ["Bluebook UI", "Real format"],
  ];
  return (
    <div ref={ref} className="fr-card w-full max-w-[280px] p-4">
      {steps.map(([label, meta], i) => {
        const on = inView || reduce;
        return (
          <div key={label} className="flex gap-3">
            <div className="flex flex-col items-center">
              <motion.span
                className="grid h-4 w-4 place-items-center rounded-full"
                initial={{ backgroundColor: "#e5e7eb" }}
                animate={{ backgroundColor: on ? "#018dff" : "#e5e7eb" }}
                transition={{ duration: reduce ? 0 : 0.3, delay: reduce ? 0 : 0.2 + i * 0.35 }}
              >
                <Check className="h-2.5 w-2.5 text-white" strokeWidth={4} />
              </motion.span>
              {i < steps.length - 1 && (
                <span className="relative my-1 w-[2px] flex-1 overflow-hidden rounded-full bg-[#f1f1f1]">
                  <motion.span
                    className="absolute inset-0 origin-top bg-[#018dff]"
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: on ? 1 : 0 }}
                    transition={{ duration: reduce ? 0 : 0.35, delay: reduce ? 0 : 0.4 + i * 0.35 }}
                  />
                </span>
              )}
            </div>
            <div className={`flex flex-1 items-baseline justify-between ${i < steps.length - 1 ? "pb-4" : ""}`}>
              <span className="text-[15px] font-medium tracking-[-0.13px] text-[#018dff]">{label}</span>
              <span className="text-[12px] tabular-nums text-[#9ca3af]">{meta}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PacingCard() {
  return (
    <div className="fr-card flex w-full max-w-[280px] items-center justify-between gap-4 py-3 pl-5 pr-3">
      <span className="min-w-0 truncate text-[15px] text-[#c4c1bd]">Reading and Writing</span>
      <div className="flex shrink-0 items-center gap-3">
        <div className="whitespace-nowrap text-right">
          <p className="text-[22px] font-medium leading-6 tracking-[-0.4px] text-[#121212]">Pace</p>
          <p className="text-[17px] tabular-nums tracking-[-0.2px] text-[#848281]">~ 71 secs</p>
        </div>
        <span className="flex flex-col items-center gap-1.5 rounded-full border border-[#eee] px-2 py-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#018dff]" />
          <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true">
            <path d="M6 0 0 7h4l-1 5 7-7H6l1-5Z" fill="#ffbe4c" />
          </svg>
          <span className="h-1.5 w-1.5 rounded-full bg-[#ff5310]" />
        </span>
      </div>
    </div>
  );
}

const BUBBLES = [
  ["🎩", "#9553f9"],
  ["🐙", "#018dff"],
  ["🤝", "#34c759"],
  ["😎", "#018dff"],
  ["❤️‍🔥", "#ef4444"],
  ["😋", "#ffbe4c"],
  ["🦊", "#ff5310"],
];

function FunBubbles() {
  const reduce = useReducedMotion();
  return (
    <div className="-mx-6 flex items-center justify-center">
      {BUBBLES.map(([emoji, bg], i) => (
        <motion.div
          key={emoji}
          drag={!reduce}
          dragSnapToOrigin
          dragElastic={0.25}
          whileTap={{ scale: 0.92, cursor: "grabbing" }}
          transition={{ type: "spring", bounce: 0.25, duration: 0.45 }}
          className="grid h-[72px] w-[72px] shrink-0 cursor-grab touch-none select-none place-items-center rounded-full text-[30px] ring-4 ring-[#fbfaf9]"
          style={{ background: bg, marginLeft: i === 0 ? 0 : -14, zIndex: BUBBLES.length - i }}
          aria-hidden="true"
        >
          {emoji}
        </motion.div>
      ))}
    </div>
  );
}

function TileText({ title, body }: { title: string; body: string }) {
  return (
    <div className="fr-tile__text">
      <h3 className="fr-h5">{title}</h3>
      <p>{body}</p>
    </div>
  );
}

export function Explore() {
  return (
    <section className="fr-explore" aria-labelledby="fr-explore-title">
      <div className="fr-wrap">
        <h2 id="fr-explore-title" className="fr-title fr-explore__title">
          Explore the Digital SAT in a whole new way.
        </h2>

        <div className="fr-explore__grid">
          <div className="fr-panel fr-tile fr-tile--tall">
            <ul className="fr-easy">
              {EASY_ROWS.map((row) => (
                <li key={row.title}>
                  <a href={row.href} className="fr-easy__row fr-press">
                    <span className="fr-easy__icon" style={{ background: row.color }}>
                      {row.icon}
                    </span>
                    <span>
                      <span className="fr-easy__title">
                        {row.title}
                        {row.badge && <span className="fr-easy__badge">{row.badge}</span>}
                      </span>
                      <span className="fr-easy__desc block">{row.desc}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <TileText
              title="Easy"
              body="Whether you are starting out or chasing a 1500+, Mori makes it easy."
            />
          </div>

          <div className="fr-panel fr-tile">
            <div className="fr-tile__visual">
              <div className="grid h-[104px] w-full place-items-center rounded-[10px] bg-[#eaf8ee]">
                <BackupButton />
              </div>
            </div>
            <TileText title="Official" body="Real College Board questions. Real exam difficulty." />
          </div>

          <div className="fr-panel fr-tile">
            <div className="fr-tile__visual">
              <TimelineCard />
            </div>
            <TileText title="Complete" body="Every Reading, Writing, and Math domain, in one place." />
          </div>

          <div className="fr-panel fr-tile">
            <div className="fr-tile__visual">
              <PacingCard />
            </div>
            <TileText title="Powerful" body="Adaptive structure, pacing data, and domain analytics." />
          </div>

          <div className="fr-panel fr-tile">
            <div className="fr-tile__visual">
              <FunBubbles />
            </div>
            <TileText title="Fun" body="Mori takes fun seriously. Drag the bubbles around." />
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. Practice, learn, review                                                */
/* -------------------------------------------------------------------------- */

function PracticeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect width="14" height="14" rx="7" fill="currentColor" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10.0744 4.54235C10.2506 4.03884 9.76658 3.55484 9.26307 3.73107L3.53771 5.73494C2.99344 5.92544 2.96251 6.68351 3.48946 6.91771L5.16162 7.6609C5.23783 7.69476 5.32794 7.64563 5.39673 7.59849L7.34209 6.26566C7.55084 6.12263 7.79972 6.38084 7.64911 6.58419L6.27378 8.44112C6.21535 8.52002 6.13945 8.63238 6.17932 8.7221L6.88771 10.316C7.12191 10.8429 7.87998 10.812 8.07048 10.2677L10.0744 4.54235Z"
        fill="white"
      />
    </svg>
  );
}
function LearnIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect width="14" height="14" rx="7" fill="currentColor" />
      <path d="M7 3.9v5.7m0 0 2.15-2.15M7 9.6 4.86 7.47" stroke="white" strokeWidth="1.43" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function ReviewIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect width="14" height="14" rx="7" fill="currentColor" />
      <path d="M4.3 5.3A3 3 0 0 1 9.6 5.6M9.7 8.7A3 3 0 0 1 4.4 8.4" stroke="white" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M9.9 3.9v1.9H8M4.1 10.1V8.2H6" stroke="white" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PhoneTile({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`fr-phonetile ${className}`}>
      <div className="fr-phonetile__device">
        <PhoneFrame label={label}>{children}</PhoneFrame>
      </div>
    </div>
  );
}

const TRIO = [
  { label: "Practice", color: "#018dff", icon: <PracticeIcon />, demo: <PracticeDemo /> },
  { label: "Learn", color: "#34c759", icon: <LearnIcon />, demo: <LearnDemo /> },
  { label: "Review", color: "#747484", icon: <ReviewIcon />, demo: <ReviewDemo /> },
];

export function Trio() {
  return (
    <section className="fr-wrap" aria-labelledby="fr-trio-title">
      <div className="fr-trio fr-ruled">
        <h2 id="fr-trio-title" className="fr-title">
          Practice, learn, review.
          <br />
          All in one place.
        </h2>
        <div className="fr-trio__grid">
          {TRIO.map((t) => (
            <div key={t.label}>
              <PhoneTile label={`${t.label} demo`}>{t.demo}</PhoneTile>
              <p className="fr-trio__label" style={{ color: t.color }}>
                {t.icon}
                {t.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. Features                                                               */
/* -------------------------------------------------------------------------- */

const FEATURES = [
  [
    "Official Question Bank",
    "Practice with integrated College Board DSAT questions across every Reading, Writing, and Math domain, in a clean interface built for real exam readiness.",
  ],
  [
    "Full-Length Practice Tests",
    "Sit official College Board practice tests in a Bluebook-style interface, then review every answer when you finish.",
  ],
  [
    "Daily Mixed Practice",
    "Twenty questions a day, ten from each section, shuffled fresh every session so the habit never gets stale.",
  ],
  [
    "Comprehensive Analytics",
    "Domain accuracy, pacing, and daily streaks show exactly where you stand and where to spend your next hour.",
  ],
  [
    "Open Lessons & Strategy",
    "Step-by-step lessons written for Mongolian students: test logic, pacing, and grammar rules without a private tutor.",
  ],
  [
    "100% Free Forever",
    "A non-profit open education initiative powered by Bytecode. No subscriptions, no paywalls, no hidden fees.",
  ],
];

export function Features() {
  return (
    <section className="fr-features" aria-label="Mori Prep features">
      <div className="fr-wrap">
        <ul className="fr-features__grid">
          {FEATURES.map(([title, body]) => (
            <li key={title} className="fr-features__item">
              <p className="fr-eyebrow" style={{ color: "#3784f4" }}>
                {title}
              </p>
              <p className="fr-p17">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

