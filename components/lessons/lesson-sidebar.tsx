"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { useLessonProgress } from "@/components/lessons/lesson-progress";
import { displayDomain } from "@/lib/lessons";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, Lock, RotateCcw, Star, Trophy, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const TIPS = [
  "Hi! I’m Mori. Tap the green node to start. Each part takes about two minutes.",
  "Nice start! You just found the bones of a sentence.",
  "Two down. You can spot a dependent clause now.",
  "Over halfway! Semicolons don’t scare you anymore.",
  "One more part and the trophy is yours!",
  "You did it! Time to try real SAT questions.",
];

/** Duolingo-style path through the lesson. */
export function LessonSidebar({ activeIndex }: { activeIndex: number }) {
  const p = useLessonProgress();
  const { lesson, progress, doneCount, challengeIds, finished } = p;
  const { isMobile, setOpenMobile } = useSidebar();
  const reduce = useReducedMotion();
  const [confirmReset, setConfirmReset] = useState(false);
  const pct = Math.round((doneCount / challengeIds.length) * 100);

  const go = (id: string) => {
    p.tap();
    p.goTo(id);
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon" className="duo border-r border-black/[0.06] [&_[data-sidebar=sidebar]]:bg-white">
      <SidebarHeader className="gap-4 p-3">
        <Link
          href="/lessons"
          className="flex items-center gap-3 rounded-2xl p-1.5 outline-none transition-colors hover:bg-[#f5f5f7] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
        >
          <span className="relative size-10 shrink-0 overflow-hidden rounded-xl bg-[#e6f8ee] group-data-[collapsible=icon]:size-8">
            <Image src="/character/moriprep.png" alt="" fill sizes="40px" className="scale-[1.9] object-contain object-[45%_62%]" />
          </span>
          <span className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block truncate text-[14px] font-bold tracking-[-0.01em] text-[#1d1d1f]">
              {lesson.title}
            </span>
            <span className="block truncate text-[12px] text-[#86868b]">{displayDomain(lesson.domain)}</span>
          </span>
        </Link>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-2 group-data-[collapsible=icon]:hidden">
          <div className="rounded-2xl border-2 border-[#ffe7b3] bg-[#fff8e8] px-3 py-2">
            <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#b77900]">
              <Zap className="size-3.5 fill-current" /> XP
            </p>
            <motion.p
              key={progress.xp}
              initial={reduce ? false : { scale: 1.25 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", bounce: 0.5, duration: 0.4 }}
              className="mp-num origin-left text-[22px] text-[#1d1d1f]"
            >
              {progress.xp}
            </motion.p>
          </div>
          <div className="rounded-2xl border-2 border-[#c9f0da] bg-[#effbf4] px-3 py-2">
            <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#17864b]">
              <Check className="size-3.5" strokeWidth={3} /> Parts
            </p>
            <p className="mp-num text-[22px] text-[#1d1d1f]">
              {doneCount}
              <span className="text-[14px] text-[#86868b]">/{challengeIds.length}</span>
            </p>
          </div>
          <div className="col-span-2">
            <div
              className="duo-bar !h-3"
              role="progressbar"
              aria-label="Lesson progress"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-3 pb-2 pt-1 group-data-[collapsible=icon]:px-2">
        <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#a1a1a6] group-data-[collapsible=icon]:hidden">
          Your path
        </p>
        <ol className="relative">
          {lesson.parts.map((part, i) => {
            const done = p.isDone(part.id);
            const isCurrent = !part.finish && part.id === p.currentId;
            const locked = part.finish && !finished;
            const state = part.finish ? (finished ? "trophy" : undefined) : done ? "done" : isCurrent ? "current" : undefined;
            const active = i === activeIndex;
            const last = i === lesson.parts.length - 1;
            const sub = part.finish
              ? finished
                ? "Unlocked!"
                : `${challengeIds.length - doneCount} part${challengeIds.length - doneCount === 1 ? "" : "s"} to go`
              : done
                ? "Done · +10 XP"
                : part.goal;

            return (
              <li key={part.id} className="relative">
                {/* Connector to the next node */}
                {!last && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[30px] top-[58px] h-[calc(100%-50px)] w-[4px] -translate-x-1/2 rounded-full group-data-[collapsible=icon]:hidden"
                    style={{
                      background: done && !part.finish ? "#ffb21e" : "repeating-linear-gradient(to bottom,#e5e5ea 0 6px,transparent 6px 11px)",
                    }}
                  />
                )}
                <button
                  type="button"
                  onClick={() => go(part.id)}
                  aria-current={active ? "location" : undefined}
                  aria-label={`${i + 1}. ${part.label}. ${done ? "Done" : locked ? "Locked" : isCurrent ? "Up next" : "Not started"}`}
                  className={`group/node relative flex w-full items-center gap-3 rounded-2xl px-1.5 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 ${
                    active ? "bg-[#f5f5f7]" : "hover:bg-[#fafafa]"
                  }`}
                >
                  <span className={isCurrent ? "duo-bob" : ""}>
                    <span
                      className="duo-node group-data-[collapsible=icon]:!h-8 group-data-[collapsible=icon]:!w-8"
                      data-state={state}
                    >
                      {part.finish ? (
                        locked ? <Lock className="size-[18px]" strokeWidth={2.5} /> : <Trophy className="size-5" strokeWidth={2.5} />
                      ) : done ? (
                        <Check className="size-5" strokeWidth={3.5} />
                      ) : isCurrent ? (
                        <Star className="size-5 fill-current" strokeWidth={2} />
                      ) : (
                        <span className="text-[15px] font-extrabold">{i + 1}</span>
                      )}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`text-[14px] leading-tight tracking-[-0.01em] ${
                          isCurrent || active ? "font-bold text-[#1d1d1f]" : done ? "font-semibold text-[#3a3a3c]" : "font-semibold text-[#86868b]"
                        }`}
                      >
                        {part.label}
                      </span>
                    </span>
                    <span className={`mt-0.5 block text-[12px] leading-snug ${isCurrent ? "font-semibold text-[#17864b]" : "text-[#a1a1a6]"}`}>
                      {sub}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </SidebarContent>

      <SidebarFooter className="gap-2 p-3 group-data-[collapsible=icon]:hidden">
        {/* Mascot */}
        <div className="flex items-end gap-2">
          <div className="relative size-16 shrink-0">
            <Image
              src={finished ? "/character/yoga-horse.png" : "/character/moriprep.png"}
              alt=""
              fill
              sizes="64px"
              className={`object-contain ${finished ? "" : "scale-[1.6] object-[45%_65%]"}`}
            />
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={doneCount}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: "spring", bounce: 0.35, duration: 0.45 }}
              aria-live="polite"
              className="relative mb-3 origin-bottom-left rounded-2xl border-2 border-[#e5e5ea] bg-white px-3 py-2 text-[12.5px] font-medium leading-snug text-[#3a3a3c]"
            >
              {TIPS[Math.min(doneCount, TIPS.length - 1)]}
              <span
                aria-hidden="true"
                className="absolute -left-[7px] bottom-3 size-3 rotate-45 border-b-2 border-l-2 border-[#e5e5ea] bg-white"
              />
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-1 border-t border-black/[0.05] pt-2 text-[12.5px] font-semibold">
          <Link
            href="/lessons"
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[#6e6e73] outline-none hover:bg-[#f5f5f7] hover:text-[#1d1d1f] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
          >
            <ArrowLeft className="size-3.5" /> All lessons
          </Link>
          {progress.done.length > 0 &&
            (confirmReset ? (
              <span className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    p.reset();
                    setConfirmReset(false);
                  }}
                  className="rounded-lg px-2 py-1.5 text-[#c2410c] outline-none hover:bg-[#fff0e6] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
                >
                  Reset progress
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg px-2 py-1.5 text-[#6e6e73] outline-none hover:bg-[#f5f5f7] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
                >
                  Keep
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="ml-auto flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[#6e6e73] outline-none hover:bg-[#f5f5f7] hover:text-[#1d1d1f] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
              >
                <RotateCcw className="size-3.5" /> Restart
              </button>
            ))}
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
