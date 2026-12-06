"use client";

import { useInView, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  BookOpen,
  PenLine,
  Shapes,
  Sigma,
  Variable,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import {
  LessonsVisual,
  PerformanceVisual,
  PracticeTablet,
} from "./ShowcaseVisuals";
import { Eyebrow } from "./ui";

const STEP_MS = 5200;

/**
 * Apple-style feature switcher. Plays through the items on its own while on
 * screen, pauses under the pointer, and hands control to the visitor for good
 * the moment they pick an item.
 */
function useFeatureTabs(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-25% 0px" });
  const reduce = !!useReducedMotion();
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [hover, setHover] = useState(false);
  const playing = auto && inView && !reduce && !hover;
  return {
    ref,
    active,
    auto: auto && !reduce,
    playing,
    select: (i: number) => {
      setActive(i);
      setAuto(false);
    },
    advance: () => setActive((a) => (a + 1) % count),
    stop: () => setAuto(false),
    hoverProps: {
      onPointerEnter: (e: React.PointerEvent) =>
        e.pointerType === "mouse" && setHover(true),
      onPointerLeave: () => setHover(false),
    },
  };
}

type Tabs = ReturnType<typeof useFeatureTabs>;

/** The fill that times each item. CSS-driven, linear, pausable. */
function Fill({ tabs, vertical }: { tabs: Tabs; vertical?: boolean }) {
  if (!tabs.auto) return null;
  return (
    <span
      key={tabs.active}
      aria-hidden="true"
      className={vertical ? "lp-fill lp-fill--y" : "lp-fill"}
      style={{
        animationDuration: `${STEP_MS}ms`,
        animationPlayState: tabs.playing ? "running" : "paused",
      }}
      onAnimationEnd={tabs.advance}
    />
  );
}

type Feature = { label: string; desc?: string; icon?: LucideIcon };

/** Six domains: a two-column grid of pills, the active one timing itself. */
function Chips({
  items,
  color,
  tabs,
}: {
  items: Feature[];
  color: string;
  tabs: Tabs;
}) {
  return (
    <div role="tablist" aria-label="Domains" className="lp-chips">
      {items.map(({ label, icon: Icon }, i) => {
        const on = i === tabs.active;
        return (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => tabs.select(i)}
            className="lp-chip"
            data-on={on || undefined}
            style={{ "--accent": color } as React.CSSProperties}
          >
            {on && <Fill tabs={tabs} />}
            {Icon && (
              <Icon
                className="relative h-[18px] w-[18px] shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            <span className="relative">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Three features: a vertical list; the active one opens its description. */
function List({
  items,
  color,
  tabs,
}: {
  items: Feature[];
  color: string;
  tabs: Tabs;
}) {
  return (
    <div
      role="tablist"
      aria-label="Features"
      aria-orientation="vertical"
      className="lp-flist"
      data-auto={tabs.auto || undefined}
    >
      {items.map(({ label, desc }, i) => {
        const on = i === tabs.active;
        return (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => tabs.select(i)}
            className="lp-flist__item"
            data-on={on || undefined}
            style={{ "--accent": color } as React.CSSProperties}
          >
            <span className="lp-flist__rail" aria-hidden="true">
              {on && <Fill tabs={tabs} vertical />}
            </span>
            <span className="min-w-0">
              <span className="lp-flist__label">{label}</span>
              <span className="lp-flist__desc">
                <span>{desc}</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

type RowProps = {
  id: string;
  eyebrow: string;
  color: string;
  title: ReactNode;
  lede: string;
  items: Feature[];
  layout: "chips" | "list";
  visual: (tabs: Tabs) => ReactNode;
  stage?: "bleed";
  link: { href: string; title: string; sub: string; thumb: string };
  flip?: boolean;
};

function Showcase({
  id,
  eyebrow,
  color,
  title,
  lede,
  items,
  layout,
  visual,
  stage,
  link,
  flip,
}: RowProps) {
  const tabs = useFeatureTabs(items.length);
  return (
    <section className="lp-container" aria-labelledby={id}>
      <div className="lp-section lp-hairline">
        <div
          ref={tabs.ref}
          className={flip ? "lp-show lp-show--flip" : "lp-show"}
          {...tabs.hoverProps}
        >
          <div
            className={
              stage === "bleed" ? "lp-feature lp-feature--bleed" : "lp-feature"
            }
            role="tabpanel"
            aria-label={items[tabs.active].label}
            onPointerDown={tabs.stop}
          >
            {visual(tabs)}
          </div>
          <div>
            <Eyebrow color={color}>{eyebrow}</Eyebrow>
            <h2 id={id} className="lp-title mt-5">
              {title}
            </h2>
            <p className="lp-lede mt-5">{lede}</p>
            {layout === "chips" ? (
              <Chips items={items} color={color} tabs={tabs} />
            ) : (
              <List items={items} color={color} tabs={tabs} />
            )}
            <Link href={link.href} className="lp-demo">
              <span className="lp-demo__thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={link.thumb} alt="" loading="lazy" />
              </span>
              <span>
                <span className="block text-[0.9375rem] font-medium leading-[1.45] tracking-[-0.01em] text-[#121212]">
                  {link.title}
                </span>
                <span className="block text-[0.8125rem] font-medium leading-[1.4] text-[#8a8580]">
                  {link.sub}
                </span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Three product rows: practice, lessons, analytics. */
export function Showcases() {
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
        lede="Questions in their real format. Every domain on the test, with an explanation the moment you answer."
        layout="chips"
        stage="bleed"
        items={[
          { label: "Reading", icon: BookOpen },
          { label: "Algebra", icon: Variable },
          { label: "Writing", icon: PenLine },
          { label: "Advanced Math", icon: Sigma },
          { label: "Data Analysis", icon: BarChart3 },
          { label: "Geometry", icon: Shapes },
        ]}
        visual={(tabs) => (
          <PracticeTablet index={tabs.active} auto={tabs.playing} />
        )}
        link={{
          href: "/question-rush",
          title: "Answer your first question",
          sub: "Open the question bank",
          thumb: "/assets/image.png",
        }}
      />
      <Showcase
        id="show-learn"
        flip
        eyebrow="Simple"
        color="#1f9d55"
        title={
          <>
            Learn the lessons
            <br />
            you care about.
          </>
        }
        lede="Open lessons for every section, written for Mongolian students, with strategy guides and prep books to download."
        layout="list"
        items={[
          {
            label: "Step-by-step lessons",
            desc: "Short lessons that build one rule at a time, with examples that show it working.",
          },
          {
            label: "Strategy guides",
            desc: "How to approach each question type, in a few moves you can remember on test day.",
          },
          {
            label: "Free prep books",
            desc: "Study guides for every domain, as PDFs you can download and keep.",
          },
        ]}
        visual={(tabs) => <LessonsVisual index={tabs.active} />}
        link={{
          href: "/lessons",
          title: "Browse the lessons",
          sub: "Free, no sign-up to read",
          thumb: "/assets/resources.png",
        }}
      />
      <Showcase
        id="show-review"
        eyebrow="Understandable"
        color="#e8490b"
        title={
          <>
            Test performance you
            <br />
            can understand.
          </>
        }
        lede="Clear domain accuracy breakdowns and real-time pacing. No confusing jargon, just what to review next."
        layout="list"
        items={[
          {
            label: "Domain accuracy",
            desc: "Every domain on its own line, with how it moved since last time.",
          },
          {
            label: "Weak spots",
            desc: "Your lowest-scoring topics come first, so you know what to review next.",
          },
          {
            label: "Pacing",
            desc: "Time on every question against the test's pace, so slow spots stand out.",
          },
        ]}
        visual={(tabs) => <PerformanceVisual index={tabs.active} />}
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
