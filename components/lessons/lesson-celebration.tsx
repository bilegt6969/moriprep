"use client";

import { useLessonProgress } from "@/components/lessons/lesson-progress";
import { accuracy } from "@/lib/lesson-progress";
import { practiceHref } from "@/lib/lessons";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Clock3, Target, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";

const fmt = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s >= 3600) return "1h+";
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Full-screen "Lesson complete!" moment with stat cards and confetti. */
export function LessonCelebration() {
  const { lesson, progress, celebrating, setCelebrating } = useLessonProgress();
  const reduce = useReducedMotion();
  const primary = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!celebrating) return;
    primary.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCelebrating(false);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!reduce) {
      void import("canvas-confetti").then(({ default: confetti }) => {
        const colors = ["#2fbf71", "#ffb21e", "#3784f4", "#f45ca2", "#8b5cf6"];
        confetti({ particleCount: 90, spread: 75, origin: { y: 0.35 }, colors, zIndex: 120 });
        window.setTimeout(
          () => confetti({ particleCount: 60, spread: 110, origin: { y: 0.3 }, colors, zIndex: 120 }),
          350,
        );
      });
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [celebrating, reduce, setCelebrating]);

  const acc = accuracy(progress);
  const time = progress.finishedAt ? fmt(progress.finishedAt - progress.startedAt) : "–";
  const stats = [
    { label: "Total XP", value: progress.xp, icon: Zap, c: "#ffb21e", d: "#d98e00" },
    { label: acc === null ? "Accuracy" : acc >= 90 ? "Amazing" : acc >= 70 ? "Great" : "Accuracy", value: acc === null ? "–" : `${acc}%`, icon: Target, c: "#2fbf71", d: "#1f9a57" },
    { label: "Time", value: time, icon: Clock3, c: "#3784f4", d: "#1d5fc7" },
  ];

  return (
    <AnimatePresence>
      {celebrating && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="celebrate-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="duo fixed inset-0 z-[110] grid place-items-center overflow-y-auto bg-white px-5 py-10"
        >
          <div className="flex w-full max-w-[460px] flex-col items-center text-center">
            <motion.div
              initial={reduce ? false : { scale: 0.6, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ type: "spring", bounce: 0.5, duration: 0.7 }}
              className="duo-bob relative h-[180px] w-[180px]"
            >
              <Image src="/character/yoga-horse.png" alt="" fill sizes="180px" className="object-contain" priority />
            </motion.div>
            <motion.h2
              id="celebrate-title"
              initial={reduce ? false : { y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.15, type: "spring", bounce: 0.3, duration: 0.5 }}
              className="mt-4 text-[34px] font-extrabold tracking-[-0.03em] text-[#ffb21e]"
            >
              Lesson complete!
            </motion.h2>
            <p className="mt-1 text-[16px] text-[#6e6e73]">
              You can now spot a comma splice from across the room.
            </p>

            <div className="mt-8 grid w-full grid-cols-3 gap-3">
              {stats.map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={reduce ? false : { y: 16, opacity: 0, scale: 0.9 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 + i * 0.1, type: "spring", bounce: 0.45, duration: 0.55 }}
                  className="overflow-hidden rounded-2xl border-2"
                  style={{ borderColor: s.c, background: s.c }}
                >
                  <p className="px-2 py-1 text-[11px] font-extrabold uppercase tracking-[0.06em] text-white">{s.label}</p>
                  <p className="flex items-center justify-center gap-1 rounded-[13px] bg-white py-3 text-[20px] font-extrabold tabular-nums" style={{ color: s.d }}>
                    <s.icon className="size-4" strokeWidth={2.75} />
                    {s.value}
                  </p>
                </motion.div>
              ))}
            </div>

            <div className="mt-10 flex w-full flex-col gap-3">
              <Link ref={primary} href={practiceHref(lesson.section, lesson.domain, lesson.skill)} className="duo-btn w-full">
                Practice real {lesson.skill} questions
              </Link>
              <button type="button" className="duo-btn duo-btn--white w-full" onClick={() => setCelebrating(false)}>
                Review the lesson
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
