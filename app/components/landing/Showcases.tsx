"use client";

import { SKILL_MAP } from "@/lib/lessons";
import { useInView, useReducedMotion } from "framer-motion";
import {
  Calculator,
  Check,
  CircleCheck,
  Highlighter,
  Lightbulb,
  Strikethrough,
  Timer,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LessonsScreen, PerformanceScreen, PracticeScreen } from "./ShowcaseVisuals";
import "./showcase.css";
import { Eyebrow } from "./ui";

const STEP_MS = 4600;

/**
 * Plays through the features on its own while on screen, waits while the
 * pointer or keyboard focus is inside, and hands control to the visitor for
 * good the moment they pick or touch something.
 */
function useFeatures(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-25% 0px" });
  const reduce = !!useReducedMotion();
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const playing = auto && inView && !reduce && !hover && !focus;

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % count), STEP_MS);
    return () => window.clearTimeout(t);
  }, [playing, active, count]);

  return {
    ref,
    active,
    playing,
    select: (i: number) => {
      setActive(i);
      setAuto(false);
    },
    stop: () => setAuto(false),
    pauseProps: {
      onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && setHover(true),
      onPointerLeave: () => setHover(false),
      onFocus: () => setFocus(true),
      onBlur: () => setFocus(false),
    },
  };
}

/** A phone drawn in CSS, cropped by the bottom of its tile. */
function Phone({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="sc-phone" role="group" aria-label={label}>
      <div className="sc-phone__screen">
        <div className="sc-phone__status" aria-hidden="true">
          <span>9:41</span>
          <i />
          <svg width="62" height="13" viewBox="0 0 62 13" fill="currentColor">
            <rect y="8" width="3" height="4.5" rx="1" />
            <rect x="4.6" y="5.6" width="3" height="6.9" rx="1" />
            <rect x="9.2" y="3" width="3" height="9.5" rx="1" />
            <rect x="13.8" y=".5" width="3" height="12" rx="1" />
            <path d="M28.5 12.6 25.9 10a3.7 3.7 0 0 1 5.2 0l-2.6 2.6Zm-4-4.1L23 7a7.8 7.8 0 0 1 11 0l-1.5 1.5a5.7 5.7 0 0 0-8 0Zm-2.9-3L20.2 4a11.7 11.7 0 0 1 16.6 0l-1.4 1.5a9.7 9.7 0 0 0-13.8 0Z" />
            <rect x="39.5" y=".9" width="19" height="11.2" rx="3.4" fill="none" stroke="currentColor" opacity=".4" />
            <rect x="41.2" y="2.6" width="15.6" height="7.8" rx="1.9" />
            <path d="M60 4.6v3.8c.8-.3 1.3-1 1.3-1.9S60.8 4.9 60 4.6Z" opacity=".5" />
          </svg>
        </div>
        {children}
      </div>
    </div>
  );
}

type Feature = { label: string; icon?: LucideIcon };

function Showcase({
  id,
  eyebrow,
  color,
  title,
  lede,
  features,
  demo,
  screen,
  link,
  flip,
}: {
  id: string;
  eyebrow: string;
  color: string;
  title: ReactNode;
  lede: string;
  features: Feature[];
  demo: string;
  screen: (active: number, playing: boolean) => ReactNode;
  link: { href: string; title: string; sub: string; art: string };
  flip?: boolean;
}) {
  const f = useFeatures(features.length);
  return (
    <section
      className="lp-container"
      aria-labelledby={id}
      style={{ "--accent": color } as CSSProperties}
    >
      <div className="lp-section lp-hairline">
        <div ref={f.ref} className="sc-row" data-flip={flip || undefined} {...f.pauseProps}>
          <div
            id={`${id}-stage`}
            className="sc-tile"
            role="tabpanel"
            aria-labelledby={`${id}-tab-${f.active}`}
            onPointerDown={f.stop}
          >
            <Phone label={demo}>{screen(f.active, f.playing)}</Phone>
          </div>
          <div>
            <Eyebrow color={color}>{eyebrow}</Eyebrow>
            <h2 id={id} className="lp-title mt-4">
              {title}
            </h2>
            <p className="lp-lede mt-5">{lede}</p>
            <div
              role="tablist"
              aria-labelledby={id}
              className="sc-features"
              data-two={features.length > 3 || undefined}
              onKeyDown={(e) => {
                const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
                if (!step) return;
                e.preventDefault();
                const next = (f.active + step + features.length) % features.length;
                f.select(next);
                document.getElementById(`${id}-tab-${next}`)?.focus();
              }}
            >
              {features.map(({ label, icon: Icon = Check }, i) => (
                <button
                  key={label}
                  id={`${id}-tab-${i}`}
                  type="button"
                  role="tab"
                  aria-selected={i === f.active}
                  aria-controls={`${id}-stage`}
                  tabIndex={i === f.active ? 0 : -1}
                  onClick={() => f.select(i)}
                  className="sc-feature"
                >
                  <Icon size={19} strokeWidth={2.1} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            <Link href={link.href} className="sc-link">
              <span className="sc-link__art">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={link.art} alt="" loading="lazy" />
              </span>
              <span>
                <span className="sc-link__title">{link.title}</span>
                <span className="sc-link__sub">{link.sub}</span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const SKILLS = Object.values(SKILL_MAP)
  .flat()
  .reduce((n, d) => n + d.skills.length, 0);

/** Three product rows: practice, lessons, analytics. Every line here
 *  describes something the site does today; keep it that way. */
export function Showcases() {
  return (
    <>
      <Showcase
        id="show-practice"
        eyebrow="Seamless"
        color="#a86f12"
        title={
          <>
            The best way to
            <br />
            practice the DSAT.
          </>
        }
        lede="Questions from all eight domains, with the tools you'll use on test day. Go on, tap an answer."
        features={[
          { label: "Highlighter", icon: Highlighter },
          { label: "Cross out", icon: Strikethrough },
          { label: "Instant check", icon: CircleCheck },
          { label: "Explanations", icon: Lightbulb },
          { label: "Desmos", icon: Calculator },
          { label: "Hide the timer", icon: Timer },
        ]}
        demo="Practice question you can try"
        screen={(i, playing) => <PracticeScreen index={i} playing={playing} />}
        link={{
          href: "/question-rush",
          title: "Answer your first question",
          sub: "Open the question bank",
          art: "/character/student.png",
        }}
      />
      <Showcase
        id="show-learn"
        flip
        eyebrow="Simple"
        color="#1a8549"
        title={
          <>
            Learn the lessons
            <br />
            you care about.
          </>
        }
        lede="Learn a rule by trying it, then go straight to questions on that same skill. The first lesson is sentence boundaries."
        features={[
          { label: "Lessons you do, not just read" },
          { label: `All ${SKILLS} skills, linked to practice` },
          { label: "Folders to download" },
        ]}
        demo="Lesson you can try"
        screen={(i) => <LessonsScreen index={i} />}
        link={{
          href: "/lessons",
          title: "Browse the lessons",
          sub: "Start with sentence boundaries",
          art: "/character/teacher.png",
        }}
      />
      <Showcase
        id="show-review"
        eyebrow="Understandable"
        color="#d5420a"
        title={
          <>
            Test performance
            <br />
            you can understand.
          </>
        }
        lede="See how you do in each domain, which skills need work, and how long you take. Plain numbers, no jargon."
        features={[
          { label: "Domain by domain" },
          { label: "Down to the skill" },
          { label: "Time per question" },
        ]}
        demo="Analytics with example numbers"
        screen={(i) => <PerformanceScreen index={i} />}
        link={{
          href: "/analytics",
          title: "See your analytics",
          sub: "Built from the questions you answer",
          art: "/character/yoga-horse.png",
        }}
      />
    </>
  );
}
