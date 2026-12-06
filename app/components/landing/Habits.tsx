"use client";

import {
  BarChart3,
  BookA,
  BookOpen,
  Calculator,
  ClipboardCheck,
  FileText,
  FolderDown,
  History,
  Pi,
  Timer,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PhoneFrame } from "./PhoneFrame";
import { DailyMix, Leaderboard, Rush } from "./StayOnTrack";
import { PhoneCrop, SectionLabel } from "./ui";

function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <p className="px-4 pt-1 text-[1.25rem] font-semibold tracking-[-0.02em] text-[#121212]">
        {title}
      </p>
      <div className="grid place-items-center px-3 pt-3">{children}</div>
    </>
  );
}

const ON_TRACK: {
  label: string;
  color: string;
  href: string;
  icon: LucideIcon;
  screen: ReactNode;
}[] = [
  {
    label: "Daily Mix",
    color: "#34c759",
    href: "/question-rush/daily",
    icon: Zap,
    screen: (
      <Screen title="Today">
        <DailyMix />
      </Screen>
    ),
  },
  {
    label: "Question Rush",
    color: "#f5a524",
    href: "/question-rush",
    icon: Timer,
    screen: (
      <Screen title="Rush">
        <Rush />
      </Screen>
    ),
  },
  {
    label: "Leaderboard",
    color: "#ff5310",
    href: "/leaderboard",
    icon: Trophy,
    screen: (
      <Screen title="This week">
        <Leaderboard />
      </Screen>
    ),
  },
];

/** Effortless start: Daily Mix, Question Rush, Leaderboard. */
export function OnTrack() {
  return (
    <section className="lp-container" aria-labelledby="track-heading">
      <div className="lp-section lp-hairline">
        <h2 id="track-heading" className="lp-title">
          Effortless start.
          <br />
          Masterful habits.
        </h2>
        <div className="lp-swipe mt-10 md:mt-12">
          {ON_TRACK.map(({ label, color, href, icon: Icon, screen }) => (
            <div key={label} className="lp-swipe__item">
              <PhoneCrop size="tall">
                <PhoneFrame label={`${label} demo`}>{screen}</PhoneFrame>
              </PhoneCrop>
              <SectionLabel
                color={color}
                href={href}
                icon={
                  <span
                    className="grid h-[18px] w-[18px] place-items-center rounded-[5px] text-white"
                    style={{ background: color }}
                    aria-hidden="true"
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={2.6} />
                  </span>
                }
              >
                {label}
              </SectionLabel>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const INSIDE: {
  title: string;
  desc: string;
  href: string;
  icon: LucideIcon;
  color: string;
}[] = [
  {
    title: "Question Rush",
    desc: "Timed sets that build test-day speed.",
    href: "/question-rush",
    icon: Timer,
    color: "#f5a524",
  },
  {
    title: "Daily Mix",
    desc: "20 questions a day, both sections.",
    href: "/question-rush/daily",
    icon: Zap,
    color: "#34c759",
  },
  {
    title: "Practice Tests",
    desc: "Official full-length College Board tests.",
    href: "/practice-test",
    icon: ClipboardCheck,
    color: "#018dff",
  },
  {
    title: "Math Bank",
    desc: "Algebra to geometry, filtered by skill.",
    href: "/question-rush/math",
    icon: Calculator,
    color: "#9553f9",
  },
  {
    title: "Reading & Writing Bank",
    desc: "Every RW domain in one list.",
    href: "/question-rush/rw",
    icon: FileText,
    color: "#ff5310",
  },
  {
    title: "Vocabulary",
    desc: "Words that show up on the DSAT.",
    href: "/vocabulary",
    icon: BookA,
    color: "#f966ac",
  },
  {
    title: "Analytics",
    desc: "Accuracy, pacing, and streaks.",
    href: "/analytics",
    icon: BarChart3,
    color: "#ff5310",
  },
  {
    title: "History",
    desc: "Every answer you have submitted.",
    href: "/history",
    icon: History,
    color: "#747484",
  },
  {
    title: "Leaderboard",
    desc: "Climb with every correct answer.",
    href: "/leaderboard",
    icon: Trophy,
    color: "#f5a524",
  },
  {
    title: "Lessons",
    desc: "Open strategy lessons for each section.",
    href: "/lessons",
    icon: BookOpen,
    color: "#34c759",
  },
  {
    title: "Resources",
    desc: "Prep books and formula sheets.",
    href: "/resources",
    icon: FolderDown,
    color: "#3784f4",
  },
  {
    title: "Desmos Ready",
    desc: "Math practice with the test calculator.",
    href: "/question-rush/math",
    icon: Pi,
    color: "#018dff",
  },
];

/** Twelve-item index of everything free on the platform. */
export function Inside() {
  return (
    <section className="lp-container" aria-labelledby="inside-heading">
      <div className="lp-section lp-hairline">
        <h2 id="inside-heading" className="lp-title">
          Everything inside.
          <br />
          Nothing locked.
        </h2>
        <ul className="lp-inside">
          {INSIDE.map(({ title, desc, href, icon: Icon, color }) => (
            <li key={title}>
              <Link href={href} className="lp-inside__item">
                <span
                  className="lp-inside__icon"
                  style={{ background: `${color}1a`, color }}
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" strokeWidth={2.1} />
                </span>
                <span>
                  <span className="block text-[0.9375rem] font-medium leading-[1.45] tracking-[-0.01em] text-[#121212]">
                    {title}
                  </span>
                  <span className="block text-[0.875rem] leading-[1.45] text-[#8a8580]">
                    {desc}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
