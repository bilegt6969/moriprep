"use client";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { LessonCelebration } from "@/components/lessons/lesson-celebration";
import { LessonProgressProvider, useLessonProgress } from "@/components/lessons/lesson-progress";
import { LessonSidebar } from "@/components/lessons/lesson-sidebar";
import LessonNavbar from "components/Heading/lesson-navbar";
import "components/lessons/lesson.css";
import "components/mp/mp.css";
import { challengeParts, displayDomain, type Lesson } from "@/lib/lessons";
import { HUES } from "components/mp/kit";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, Check, Clock3, Target, Zap } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

/** Reading layout for one lesson: path sidebar, game bar, centered column. */
export function LessonShell({ lesson, children }: { lesson: Lesson; children: ReactNode }) {
  return (
    <LessonProgressProvider lesson={lesson}>
      <SidebarProvider style={{ "--sidebar-width": "18rem" } as CSSProperties}>
        <ShellInner lesson={lesson}>{children}</ShellInner>
      </SidebarProvider>
    </LessonProgressProvider>
  );
}

function ShellInner({ lesson, children }: { lesson: Lesson; children: ReactNode }) {
  const [active, setActive] = useState(0);
  const p = useLessonProgress();

  // Scroll spy: the active part is the last one whose top has passed the
  // upper third of the viewport.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.33;
      let idx = 0;
      lesson.parts.forEach((part, i) => {
        const el = document.getElementById(part.id);
        if (el && el.getBoundingClientRect().top <= line) idx = i;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        idx = lesson.parts.length - 1;
      }
      setActive(idx);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [lesson.parts]);

  const hue = lesson.section === "rw" ? HUES.green : HUES.blue;
  const started = p.progress.done.length > 0;

  return (
    <>
      <LessonSidebar activeIndex={active} />
      <SidebarInset className="duo bg-white">
        <LessonNavbar />
        <div className="mp min-h-screen bg-white pb-28 font-sans text-[var(--mp-ink)] antialiased">
          <div className="mx-auto max-w-[720px] px-5 sm:px-8">
            <header id="lesson-overview" className="pb-10 pt-10 sm:pt-14">
              <p className="mp-eyebrow mb-3" style={{ color: hue.c }}>
                {lesson.section === "rw" ? "Reading & Writing" : "Math"} · {displayDomain(lesson.domain)}
              </p>
              <h1 className="mp-display">{lesson.title}</h1>
              <p className="mp-lede mt-4">{lesson.summary}</p>
              <div className="mt-6 flex flex-wrap gap-2 text-[13px] font-semibold">
                <span className="flex h-8 items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 text-[#3a3a3c]">
                  <Clock3 className="size-3.5" /> {lesson.minutes} min
                </span>
                <span className="flex h-8 items-center gap-1.5 rounded-full bg-[#fff8e8] px-3 text-[#b77900]">
                  <Zap className="size-3.5 fill-current" /> {challengeParts(lesson).length * 10}+ XP
                </span>
                <span className="flex h-8 items-center gap-1.5 rounded-full bg-[#effbf4] px-3 text-[#17864b]">
                  <Target className="size-3.5" /> {challengeParts(lesson).length} challenges
                </span>
              </div>
              <div className="mt-7">
                <button type="button" className="duo-btn" onClick={() => p.goTo(p.currentId)}>
                  {p.finished ? "Review the lesson" : started ? "Continue where you left off" : "Start lesson"}
                  <ArrowDown className="size-4" strokeWidth={3} />
                </button>
              </div>
            </header>
            {children}
          </div>
        </div>
      </SidebarInset>
      <LessonCelebration />
    </>
  );
}

/** One numbered part of a lesson, with its goal and a Continue button. */
export function LessonPart({
  id,
  n,
  title,
  children,
}: {
  id: string;
  n: number;
  title: string;
  children: ReactNode;
}) {
  const p = useLessonProgress();
  const reduce = useReducedMotion();
  const part = p.lesson.parts.find((x) => x.id === id);
  const done = p.isDone(id);
  const next = p.nextAfter(id);
  const current = id === p.currentId && !part?.finish;

  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-20 border-t border-[var(--mp-line)] py-12">
      <div className="mb-5 flex items-center gap-4">
        <span className="duo-node !h-12 !w-12" data-state={done ? (part?.finish ? "trophy" : "done") : current ? "current" : undefined}>
          {done ? <Check className="size-5" strokeWidth={3.5} /> : <span className="text-[16px] font-extrabold">{n}</span>}
        </span>
        <div className="min-w-0">
          <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--mp-muted)]">
            Part {n}
            {!part?.finish && (
              <span className={done ? "text-[#17864b]" : "text-[#b77900]"}> · {done ? "Done" : "+10 XP"}</span>
            )}
          </p>
          <h2 id={`${id}-h`} className="mp-h2">
            {title}
          </h2>
        </div>
      </div>

      {part?.goal && !part.finish && (
        <p
          className={`mb-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
            done ? "bg-[#effbf4] text-[#17864b]" : "bg-[#f5f5f7] text-[#3a3a3c]"
          }`}
        >
          {done ? <Check className="size-4" strokeWidth={3} /> : <Target className="size-4" />}
          Goal: {part.goal}
        </p>
      )}

      <div className="space-y-4 text-[17px] leading-[1.7] text-[#3a3a3c]">{children}</div>

      <AnimatePresence>
        {done && next && !part?.finish && (
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", bounce: 0.35, duration: 0.5, delay: 0.25 }}
            className="mt-6 flex justify-end"
          >
            <button type="button" className="duo-btn w-full sm:w-auto" onClick={() => p.goTo(next)}>
              Continue
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
