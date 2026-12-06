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
  PenLine,
  Pi,
  Shapes,
  Sigma,
  Timer,
  Trophy,
  Variable,
  Zap,
} from "lucide-react";
import type { ReactNode } from "react";
import { PhoneFrame as PhoneFrameWrap } from "../../components/landing/PhoneFrame";
import { DailyMix, Leaderboard, Rush } from "../../components/landing/StayOnTrack";
import {
  LearnDemo,
  PracticeDemo,
  ReviewDemo,
} from "../../components/landing/PhoneDemos";
import { PhoneTile } from "./Top";

const LESSONS_URL = "https://lessons.moriprep.xyz/lessons";

function Check({ color }: { color: string }) {
  return (
    <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden="true" style={{ color }}>
      <path d="M1 6.76 6.33 12 17 1" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  5. Showcases                                                              */
/* -------------------------------------------------------------------------- */

type ShowItem = { label: string; icon?: ReactNode };

function Showcase({
  eyebrow,
  color,
  title,
  lede,
  items,
  oneColumn,
  demo,
  demoLabel,
  link,
  flip,
}: {
  eyebrow: string;
  color: string;
  title: ReactNode;
  lede: string;
  items: ShowItem[];
  oneColumn?: boolean;
  demo: ReactNode;
  demoLabel: string;
  link: { href: string; title: string; sub: string; thumb: string };
  flip?: boolean;
}) {
  return (
    <section className={`fr-wrap ${flip ? "fr-show--flip" : ""}`}>
      <div className="fr-show fr-ruled">
        <div className="fr-show__grid">
          <div className="fr-panel fr-phonetile fr-show__media">
            <div className="fr-phonetile__device">
              <PhoneFrameWrap label={demoLabel}>{demo}</PhoneFrameWrap>
            </div>
          </div>
          <div>
            <p className="fr-eyebrow" style={{ color }}>
              {eyebrow}
            </p>
            <h2 className="fr-title fr-show__title">{title}</h2>
            <p className="fr-lede fr-show__lede">{lede}</p>
            <ul className={`fr-show__list ${oneColumn ? "fr-show__list--one" : ""}`} style={{ color }}>
              {items.map((item) => (
                <li key={item.label}>
                  {item.icon ?? <Check color={color} />}
                  {item.label}
                </li>
              ))}
            </ul>
            <a href={link.href} className="fr-demo fr-press">
              <span className="fr-demo__thumb">
                <img src={link.thumb} alt="" loading="lazy" />
              </span>
              <span>
                <span className="fr-demo__title block">{link.title}</span>
                <span className="fr-demo__sub block">{link.sub}</span>
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

const icon = (Icon: typeof BookOpen) => (
  <Icon className="h-[19px] w-[19px] shrink-0" strokeWidth={1.9} aria-hidden="true" />
);

export function Showcases() {
  return (
    <>
      <Showcase
        eyebrow="Seamless"
        color="#ca9230"
        title={
          <>
            The best way to
            <br />
            practice the DSAT.
          </>
        }
        lede="Questions in their real format. Every domain on the test, with an explanation the moment you answer."
        items={[
          { label: "Reading", icon: icon(BookOpen) },
          { label: "Algebra", icon: icon(Variable) },
          { label: "Writing", icon: icon(PenLine) },
          { label: "Advanced Math", icon: icon(Sigma) },
          { label: "Data Analysis", icon: icon(BarChart3) },
          { label: "Geometry", icon: icon(Shapes) },
        ]}
        demo={<PracticeDemo />}
        demoLabel="Practice question demo"
        link={{
          href: "/question-rush",
          title: "Answer your first question",
          sub: "Open the question bank",
          thumb: "/assets/image.png",
        }}
      />
      <Showcase
        flip
        eyebrow="Simple"
        color="#44c67f"
        title={
          <>
            Learn the lessons
            <br />
            you care about.
          </>
        }
        lede="Open lessons for every section, written for Mongolian students, with strategy guides and prep books to download."
        items={[
          { label: "Step-by-Step Lessons" },
          { label: "Strategy Guides" },
          { label: "Free Prep Books" },
        ]}
        oneColumn
        demo={<LearnDemo />}
        demoLabel="Lessons demo"
        link={{
          href: LESSONS_URL,
          title: "Browse the lessons",
          sub: "Free, no sign-up to read",
          thumb: "/assets/resources.png",
        }}
      />
      <Showcase
        eyebrow="Understandable"
        color="#ff5310"
        title={
          <>
            Test performance you
            <br />
            can understand.
          </>
        }
        lede="Clear domain accuracy breakdowns and real-time pacing. No confusing jargon, just what to review next."
        items={[
          { label: "Domain Accuracy Tracking" },
          { label: "Weak Spot Identification" },
          { label: "Real-Time Pacing Metrics" },
        ]}
        oneColumn
        demo={<ReviewDemo />}
        demoLabel="Analytics demo"
        link={{
          href: "/analytics",
          title: "See your analytics",
          sub: "Updated after every question",
          thumb: "/assets/image copy.png",
        }}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  6. Free                                                                   */
/* -------------------------------------------------------------------------- */

export function Free() {
  const items = ["Free Forever", "No Ads", "No Paywalls", "No Hidden Fees", "Non-Profit"];
  return (
    <section className="fr-wrap" aria-labelledby="fr-free-title">
      <div className="fr-free fr-ruled">
        <div className="fr-free__grid">
          <div>
            <img
              src="/character/yoga-horse.png"
              alt=""
              className="fr-free__art"
              loading="lazy"
              width={1254}
              height={1254}
            />
          </div>
          <div>
            <p className="fr-eyebrow" style={{ color: "#3784f4" }}>
              Free
            </p>
            <h2 id="fr-free-title" className="fr-title fr-show__title">
              Zero paywalls.
              <br />
              Total focus.
            </h2>
            <p className="fr-lede fr-show__lede">
              Mori Prep is free forever under Bytecode. No locked modules, no
              trial that runs out, and no ads between questions.
            </p>
            <ul className="fr-show__list" style={{ color: "#3784f4" }}>
              {items.map((item) => (
                <li key={item}>
                  <Check color="#3784f4" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  7. Onboarding trio → Stay on track                                        */
/* -------------------------------------------------------------------------- */

function ScreenHeader({ title }: { title: string }) {
  return (
    <p className="px-4 pt-1 text-[1.25rem] font-semibold tracking-[-0.02em] text-[#121212]">
      {title}
    </p>
  );
}

const ON_TRACK = [
  {
    label: "Daily Mix",
    color: "#34c759",
    href: "/question-rush/daily",
    screen: (
      <>
        <ScreenHeader title="Today" />
        <div className="grid place-items-center px-3 pt-3">
          <DailyMix />
        </div>
      </>
    ),
    icon: <Zap className="h-3.5 w-3.5" strokeWidth={2.6} />,
  },
  {
    label: "Question Rush",
    color: "#ffbe4c",
    href: "/question-rush",
    screen: (
      <>
        <ScreenHeader title="Rush" />
        <div className="grid place-items-center px-3 pt-3">
          <Rush />
        </div>
      </>
    ),
    icon: <Timer className="h-3.5 w-3.5" strokeWidth={2.6} />,
  },
  {
    label: "Leaderboard",
    color: "#ff5310",
    href: "/leaderboard",
    screen: (
      <>
        <ScreenHeader title="This week" />
        <div className="grid place-items-center px-3 pt-3">
          <Leaderboard />
        </div>
      </>
    ),
    icon: <Trophy className="h-3.5 w-3.5" strokeWidth={2.6} />,
  },
];

export function OnTrack() {
  return (
    <section className="fr-wrap" aria-labelledby="fr-track-title">
      <div className="fr-trio" style={{ padding: "100px 0 120px" }}>
        <h2 id="fr-track-title" className="fr-title">
          Effortless start.
          <br />
          Masterful habits.
        </h2>
        <div className="fr-trio__grid">
          {ON_TRACK.map((t) => (
            <div key={t.label}>
              <PhoneTile label={`${t.label} demo`} className="fr-phonetile--tall">
                {t.screen}
              </PhoneTile>
              <a href={t.href} className="fr-trio__label" style={{ color: t.color }}>
                <span
                  className="grid h-[18px] w-[18px] place-items-center rounded-[5px] text-white"
                  style={{ background: t.color }}
                  aria-hidden="true"
                >
                  {t.icon}
                </span>
                {t.label}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  8. Everything inside (new, Mori-specific)                                 */
/*     Styled after family.co's Developers dropdown items.                    */
/* -------------------------------------------------------------------------- */

const INSIDE = [
  { title: "Question Rush", desc: "Timed sets that build test-day speed.", href: "/question-rush", icon: Timer, color: "#ffbe4c" },
  { title: "Daily Mix", desc: "20 questions a day, both sections.", href: "/question-rush/daily", icon: Zap, color: "#34c759" },
  { title: "Practice Tests", desc: "Official full-length College Board tests.", href: "/practice-test", icon: ClipboardCheck, color: "#018dff" },
  { title: "Math Bank", desc: "Algebra to geometry, filtered by skill.", href: "/question-rush/math", icon: Calculator, color: "#9553f9" },
  { title: "Reading & Writing Bank", desc: "Every RW domain in one list.", href: "/question-rush/rw", icon: FileText, color: "#ff5310" },
  { title: "Vocabulary", desc: "Words that show up on the DSAT.", href: "/vocabulary", icon: BookA, color: "#f966ac" },
  { title: "Analytics", desc: "Accuracy, pacing, and streaks.", href: "/analytics", icon: BarChart3, color: "#ff5310" },
  { title: "History", desc: "Every answer you have submitted.", href: "/history", icon: History, color: "#747484" },
  { title: "Leaderboard", desc: "Climb with every correct answer.", href: "/leaderboard", icon: Trophy, color: "#ffbe4c" },
  { title: "Lessons", desc: "Open strategy lessons for each section.", href: LESSONS_URL, icon: BookOpen, color: "#34c759" },
  { title: "Resources", desc: "Prep books and formula sheets.", href: "/resources", icon: FolderDown, color: "#3784f4" },
  { title: "Desmos Ready", desc: "Math practice with the test calculator.", href: "/question-rush/math", icon: Pi, color: "#018dff" },
];

export function Inside() {
  return (
    <section className="fr-wrap" aria-labelledby="fr-inside-title">
      <div className="fr-inside fr-ruled">
        <h2 id="fr-inside-title" className="fr-title">
          Everything inside.
          <br />
          Nothing locked.
        </h2>
        <ul className="fr-inside__grid">
          {INSIDE.map(({ title, desc, href, icon: Icon, color }) => (
            <li key={title}>
              <a href={href} className="fr-inside__item fr-press">
                <span
                  className="fr-inside__icon"
                  style={{ background: `${color}1a`, color }}
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" strokeWidth={2.1} />
                </span>
                <span>
                  <span className="fr-inside__title block">{title}</span>
                  <span className="fr-inside__desc block">{desc}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
