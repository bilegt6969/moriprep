"use client";

import { SKILL_MAP } from "@/lib/lessons";
import { useInView, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LessonsStage, PerformanceStage, PracticeStage } from "./ShowcaseVisuals";
import "./showcase.css";
import { Eyebrow } from "./ui";

const STEP_MS = 5200;

/**
 * Plays through the details on its own while on screen, waits while the
 * pointer or keyboard focus is inside, and hands control to the visitor for
 * good the moment they pick or touch something.
 */
function useDetails(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-25% 0px" });
  const reduce = !!useReducedMotion();
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  return {
    ref,
    active,
    auto: auto && !reduce,
    playing: auto && inView && !reduce && !hover && !focus,
    select: (i: number) => {
      setActive(i);
      setAuto(false);
    },
    advance: () => setActive((a) => (a + 1) % count),
    stop: () => setAuto(false),
    pauseProps: {
      onPointerEnter: (e: React.PointerEvent) =>
        e.pointerType === "mouse" && setHover(true),
      onPointerLeave: () => setHover(false),
      onFocus: () => setFocus(true),
      onBlur: () => setFocus(false),
    },
  };
}

export type Details = ReturnType<typeof useDetails>;

type Detail = { label: string; desc: string };

function Showcase({
  id,
  eyebrow,
  color,
  title,
  lede,
  link,
  details,
  stage,
}: {
  id: string;
  eyebrow: string;
  color: string;
  title: ReactNode;
  lede: string;
  link: { href: string; label: string };
  details: Detail[];
  stage: (d: Details) => ReactNode;
}) {
  const d = useDetails(details.length);
  return (
    <section
      className="lp-container"
      aria-labelledby={id}
      style={{ "--accent": color } as CSSProperties}
    >
      <div className="lp-section lp-hairline">
        <div className="sc-head">
          <div>
            <Eyebrow color={color}>{eyebrow}</Eyebrow>
            <h2 id={id} className="lp-title mt-4">
              {title}
            </h2>
          </div>
          <div>
            <p className="lp-lede">{lede}</p>
            <Link href={link.href} className="lp-link mt-2">
              {link.label}
              <ArrowRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div ref={d.ref} {...d.pauseProps}>
          <div
            id={`${id}-stage`}
            className="sc-stage"
            role="tabpanel"
            aria-labelledby={`${id}-tab-${d.active}`}
            onPointerDown={d.stop}
          >
            {stage(d)}
          </div>

          <div
            role="tablist"
            aria-labelledby={id}
            className="sc-details"
            data-count={details.length}
            onKeyDown={(e) => {
              const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!step) return;
              e.preventDefault();
              const next = (d.active + step + details.length) % details.length;
              d.select(next);
              document.getElementById(`${id}-tab-${next}`)?.focus();
            }}
          >
            {details.map(({ label, desc }, i) => {
              const on = i === d.active;
              return (
                <button
                  key={i}
                  id={`${id}-tab-${i}`}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls={`${id}-stage`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => d.select(i)}
                  className="sc-detail"
                >
                  <span className="sc-detail__line" aria-hidden="true">
                    {on && (
                      <span
                        className={d.auto ? "sc-detail__fill sc-detail__fill--timed" : "sc-detail__fill"}
                        style={
                          d.auto
                            ? {
                                animationDuration: `${STEP_MS}ms`,
                                animationPlayState: d.playing ? "running" : "paused",
                              }
                            : undefined
                        }
                        onAnimationEnd={d.advance}
                      />
                    )}
                  </span>
                  <span className="sc-detail__label">{label}</span>
                  <span className="sc-detail__desc">{desc}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

const SKILLS = Object.values(SKILL_MAP)
  .flat()
  .reduce((n, d) => n + d.skills.length, 0);

/** Three product sections: practice, lessons, analytics. Every line here
 *  describes something the site does today; keep it that way. */
export function Showcases() {
  const [math, setMath] = useState(false);
  return (
    <>
      <Showcase
        id="show-practice"
        eyebrow="Seamless"
        color="#b7801f"
        title={
          <>
            The best way to
            <br />
            practice the DSAT.
          </>
        }
        lede="All eight domains, on a screen that works like test day. Try it here: mark it up, cross answers out, and check yourself."
        link={{ href: "/question-rush", label: "Answer your first question" }}
        details={[
          math
            ? { label: "Graph it", desc: "The Desmos calculator opens beside the question." }
            : { label: "Mark it up", desc: "Highlight or underline the words that matter as you read." },
          { label: "Cross answers out", desc: "Rule out what can't be right, and bring it back if you change your mind." },
          { label: "Check right away", desc: "Find out now, while you still remember how you got there." },
          { label: "See why", desc: "Open the explanation without leaving the question." },
        ]}
        stage={(d) => <PracticeStage details={d} math={math} onMath={setMath} />}
      />
      <Showcase
        id="show-learn"
        eyebrow="Simple"
        color="#1a8549"
        title={
          <>
            Learn the lessons
            <br />
            you care about.
          </>
        }
        lede="Learn one rule by trying it, then go straight to questions on that same skill."
        link={{ href: "/lessons", label: "Browse the lessons" }}
        details={[
          { label: "Lessons you do", desc: "Start with sentence boundaries: six short parts, about 12 minutes." },
          { label: "Every skill in one place", desc: `All ${SKILLS} DSAT skills, each one linked to practice questions.` },
          { label: "Folders to download", desc: "Files for Math, Reading and Writing, and college applications." },
        ]}
        stage={(d) => <LessonsStage index={d.active} />}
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
        link={{ href: "/analytics", label: "See your analytics" }}
        details={[
          { label: "Domain by domain", desc: "Your accuracy in each part of the test, side by side." },
          { label: "Down to the skill", desc: "Open a domain to find the exact skill that's costing you points." },
          { label: "Time per question", desc: "Your average time, next to your time on the ones you got right." },
        ]}
        stage={(d) => <PerformanceStage index={d.active} />}
      />
    </>
  );
}
