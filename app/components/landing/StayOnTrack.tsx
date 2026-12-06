"use client";

import {
  LayoutGroup,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import { Flame, Play, Plus, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { HUES } from "./PhoneDemos";

const settle = { type: "spring" as const, bounce: 0, duration: 0.45 };

function Arrow() {
  return (
    <svg width="14" height="12" viewBox="0 0 18 15" fill="none" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.94417 0.373474L17.2534 7.49997L9.94417 14.6265L8.7225 13.3735L13.8492 8.37497H0L0 6.62497L13.8492 6.62497L8.7225 1.62647L9.94417 0.373474Z"
        fill="currentColor"
      />
    </svg>
  );
}

function Tile({
  title,
  body,
  href,
  linkLabel,
  hue,
  children,
}: {
  title: string;
  body: string;
  href: string;
  linkLabel: string;
  hue: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col">
      <div className="relative grid h-[19rem] place-items-center overflow-hidden rounded-[1.5rem] bg-[#f6f5f3] p-5">
        {children}
      </div>
      <h3 className="lp-h3 mt-5">{title}</h3>
      <p className="lp-body mt-1.5 max-w-[36ch]">{body}</p>
      <Link href={href} className="lp-link mt-1 w-fit" style={{ color: hue }}>
        {linkLabel}
        <Arrow />
      </Link>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Daily mix: 20 segments (10 per section), 14 fill once in view             */
/* -------------------------------------------------------------------------- */

export function DailyMix() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const done = 14;

  return (
    <div
      ref={ref}
      className="w-full max-w-[15rem] rounded-[1.25rem] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_16px_32px_-16px_rgba(0,0,0,0.16)]"
    >
      <div className="relative mx-auto h-32 w-32">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
          {Array.from({ length: 20 }).map((_, i) => (
            <motion.circle
              key={i}
              cx="50"
              cy="50"
              r="42"
              fill="none"
              strokeWidth="9"
              pathLength={100}
              strokeDasharray="3.6 96.4"
              strokeDashoffset={-(i * 5 + 0.7)}
              initial={{ stroke: "#efece8" }}
              animate={{
                stroke:
                  inView && i < done
                    ? i % 2 === 0
                      ? HUES.practice
                      : "#7cb8ff"
                    : "#efece8",
              }}
              transition={{
                duration: reduce ? 0 : 0.25,
                delay: reduce ? 0 : 0.15 + i * 0.035,
              }}
            />
          ))}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-[1.75rem] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[#121212]">
              {done}
              <span className="text-[#c4bfb8]">/20</span>
            </p>
            <p className="mt-1 text-[0.6875rem] text-[#8a8580]">today</p>
          </div>
        </div>
      </div>
      <ul className="mt-4 flex flex-col gap-1.5 text-[0.75rem] tracking-[-0.005em]">
        {[
          ["Reading and Writing", "7 of 10", HUES.practice],
          ["Math", "7 of 10", "#7cb8ff"],
        ].map(([label, n, color]) => (
          <li key={label as string} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: color as string }} />
            <span className="flex-1 text-[#57534e]">{label}</span>
            <span className="tabular-nums font-medium text-[#121212]">{n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Question Rush: tap start, a 30 second ring runs down                       */
/* -------------------------------------------------------------------------- */

const RUSH_SECONDS = 30;

export function Rush() {
  const [left, setLeft] = useState(RUSH_SECONDS);
  const [running, setRunning] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!running) return;
    if (left === 0) {
      setRunning(false);
      return;
    }
    const t = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [running, left]);

  const finished = left === 0;
  const solved = Math.floor((RUSH_SECONDS - left) / 4);

  return (
    <div className="w-full max-w-[15rem] rounded-[1.25rem] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_16px_32px_-16px_rgba(0,0,0,0.16)]">
      <div className="relative mx-auto h-32 w-32">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r="42" fill="none" stroke="#fdeadb" strokeWidth="9" />
          <motion.circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke={HUES.review}
            strokeWidth="9"
            strokeLinecap="round"
            initial={false}
            animate={{ pathLength: left / RUSH_SECONDS }}
            transition={
              reduce || !running
                ? { duration: reduce ? 0 : 0.4, ease: [0.23, 1, 0.32, 1] }
                : { duration: 1, ease: "linear" }
            }
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div aria-live="polite">
            <p className="text-[1.75rem] font-semibold leading-none tracking-[-0.03em] tabular-nums text-[#121212]">
              0:{String(left).padStart(2, "0")}
            </p>
            <p className="mt-1 flex items-center justify-center gap-1 text-[0.6875rem] tabular-nums text-[#8a8580]">
              <Flame className="h-3 w-3" style={{ color: HUES.review }} fill={HUES.review} />
              {solved} solved
            </p>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          if (finished) setLeft(RUSH_SECONDS);
          setRunning((r) => (finished ? true : !r));
        }}
        className="lp-press mx-auto mt-4 flex h-9 items-center gap-1.5 rounded-full px-4 text-[0.8125rem] font-medium text-white"
        style={{ background: HUES.review }}
      >
        {finished ? (
          <>
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.5} /> Go again
          </>
        ) : running ? (
          "Pause"
        ) : (
          <>
            <Play className="h-3.5 w-3.5" fill="currentColor" />
            {left === RUSH_SECONDS ? "Start the rush" : "Resume"}
          </>
        )}
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Leaderboard: each correct answer moves you up one row                      */
/* -------------------------------------------------------------------------- */

const RIVALS = [
  { id: "fox", name: "Student A", avatar: "🦊", bg: "#ff5310", points: 2480 },
  { id: "octo", name: "Student B", avatar: "🐙", bg: "#018dff", points: 2310 },
  { id: "alien", name: "Student C", avatar: "👽", bg: "#f966ac", points: 2150 },
];

export function Leaderboard() {
  const [you, setYou] = useState(2040);
  const reduce = useReducedMotion();
  const rows = [...RIVALS, { id: "you", name: "You", avatar: "😎", bg: "#34c759", points: you }]
    .sort((a, b) => b.points - a.points);
  const top = rows[0].id === "you";

  return (
    <div className="w-full max-w-[15rem] rounded-[1.25rem] bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_16px_32px_-16px_rgba(0,0,0,0.16)]">
      <LayoutGroup>
        <ol className="flex flex-col gap-1">
          {rows.map((row, i) => {
            const isYou = row.id === "you";
            return (
              <motion.li
                key={row.id}
                layout={!reduce}
                transition={settle}
                className="flex h-10 items-center gap-2.5 rounded-xl px-2"
                style={{ background: isYou ? "#eafaf0" : "transparent" }}
              >
                <span className="w-3 text-[0.6875rem] font-semibold tabular-nums text-[#8a8580]">
                  {i + 1}
                </span>
                <span
                  className="grid h-7 w-7 place-items-center rounded-full text-[0.875rem]"
                  style={{ background: row.bg }}
                  aria-hidden="true"
                >
                  {row.avatar}
                </span>
                <span className="flex-1 text-[0.8125rem] font-medium tracking-[-0.01em] text-[#121212]">
                  {row.name}
                </span>
                <span className="text-[0.75rem] tabular-nums text-[#57534e]">
                  {row.points.toLocaleString("en-US")}
                </span>
              </motion.li>
            );
          })}
        </ol>
      </LayoutGroup>
      <button
        type="button"
        onClick={() => setYou((p) => (top ? 2040 : p + 180))}
        className="lp-press mx-auto mt-2 flex h-9 items-center gap-1.5 rounded-full px-4 text-[0.8125rem] font-medium text-white"
        style={{ background: HUES.learn }}
      >
        {top ? (
          <>
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.5} /> Start over
          </>
        ) : (
          <>
            <Plus className="h-3.5 w-3.5" strokeWidth={3} /> Answer correctly
          </>
        )}
      </button>
    </div>
  );
}

export function StayOnTrack() {
  return (
    <section className="lp-container" aria-labelledby="track-heading">
      <div className="lp-section lp-hairline">
        <div className="max-w-2xl">
          <h2 id="track-heading" className="lp-title">
            Start in seconds.
            <br />
            Stay on track for months.
          </h2>
          <p className="lp-lede mt-5">
            A short daily mix, a timed rush when you have five minutes, and a
            leaderboard that makes the habit stick.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-x-5 gap-y-12 sm:grid-cols-2 md:mt-12 lg:grid-cols-3 sm:[&>*:last-child]:col-span-2 lg:[&>*:last-child]:col-span-1">
          <Tile
            title="Daily mix"
            body="Twenty questions a day, ten from each section, in a fresh shuffle every session."
            href="/question-rush/daily"
            linkLabel="Start today's mix"
            hue={HUES.practice}
          >
            <DailyMix />
          </Tile>
          <Tile
            title="Question Rush"
            body="Race the clock to build speed. Pacing matters as much as accuracy on test day."
            href="/question-rush"
            linkLabel="Play Question Rush"
            hue={HUES.review}
          >
            <Rush />
          </Tile>
          <Tile
            title="Leaderboard"
            body="Every correct answer counts. Climb past friends and keep your streak alive."
            href="/leaderboard"
            linkLabel="See the leaderboard"
            hue={HUES.learn}
          >
            <Leaderboard />
          </Tile>
        </div>
      </div>
    </section>
  );
}
