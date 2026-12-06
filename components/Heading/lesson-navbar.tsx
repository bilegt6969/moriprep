"use client";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { useLessonProgress } from "@/components/lessons/lesson-progress";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Volume2, VolumeX, X, Zap } from "lucide-react";
import Link from "next/link";

/** Lesson top bar: close, chunky progress, XP with "+10" pops, sound. */
export default function LessonNavbar() {
  const { progress, doneCount, challengeIds, bursts, muted, toggleMute } = useLessonProgress();
  const reduce = useReducedMotion();
  const pct = Math.round((doneCount / challengeIds.length) * 100);

  return (
    <header className="duo sticky top-0 z-50 border-b border-black/[0.06] bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[980px] items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <SidebarTrigger className="size-9 rounded-xl" />
        <Link
          href="/lessons"
          aria-label="Close lesson"
          className="grid size-9 shrink-0 place-items-center rounded-xl text-[#a1a1a6] outline-none transition-colors hover:bg-[#f5f5f7] hover:text-[#1d1d1f] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
        >
          <X className="size-5" strokeWidth={2.5} />
        </Link>

        <div
          className="duo-bar mx-1 flex-1"
          role="progressbar"
          aria-label={`${doneCount} of ${challengeIds.length} parts done`}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${pct}%` }} />
        </div>

        <div className="relative">
          <motion.span
            key={progress.xp}
            initial={reduce ? false : { scale: 1.2 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", bounce: 0.55, duration: 0.45 }}
            className="flex h-9 items-center gap-1 rounded-xl px-2 text-[15px] font-extrabold tabular-nums text-[#e09600]"
            aria-label={`${progress.xp} XP`}
          >
            <Zap className="size-[18px] fill-[#ffb21e] text-[#ffb21e]" />
            {progress.xp}
          </motion.span>
          {/* +XP pops */}
          <AnimatePresence>
            {bursts.map((b) => (
              <motion.span
                key={b.id}
                aria-hidden="true"
                initial={{ opacity: 0, y: 6, scale: 0.8 }}
                animate={{ opacity: 1, y: reduce ? 0 : 30, scale: 1 }}
                exit={{ opacity: 0, y: reduce ? 0 : 42 }}
                transition={{ type: "spring", bounce: 0.4, duration: 0.6 }}
                className="pointer-events-none absolute right-0 top-2 whitespace-nowrap rounded-full bg-[#ffb21e] px-2 py-0.5 text-[12px] font-extrabold text-white shadow-[0_2px_0_#d98e00]"
              >
                +{b.amount} XP
              </motion.span>
            ))}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={toggleMute}
          aria-pressed={!muted}
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
          className="grid size-9 shrink-0 place-items-center rounded-xl text-[#a1a1a6] outline-none transition-colors hover:bg-[#f5f5f7] hover:text-[#1d1d1f] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
        >
          {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        </button>
      </div>
    </header>
  );
}
