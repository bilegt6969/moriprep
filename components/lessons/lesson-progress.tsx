"use client";

import { challengeParts, markLessonDone, type Lesson } from "@/lib/lessons";
import {
  completePart,
  emptyProgress,
  isFinished,
  PART_XP,
  ANSWER_XP,
  readProgress,
  recordAnswer,
  writeProgress,
  type LessonProgress,
} from "@/lib/lesson-progress";
import { sfx, SOUND_KEY } from "@/lib/lesson-sfx";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export interface XpBurst {
  id: number;
  amount: number;
}

interface Api {
  lesson: Lesson;
  progress: LessonProgress;
  loaded: boolean;
  challengeIds: string[];
  doneCount: number;
  finished: boolean;
  isDone: (partId: string) => boolean;
  /** First part that isn't done yet (the finish node once all are). */
  currentId: string;
  complete: (partId: string) => void;
  answer: (correct: boolean) => void;
  tap: () => void;
  /** Play a sound without scoring anything. */
  sound: (s: keyof typeof sfx) => void;
  reset: () => void;
  goTo: (partId: string) => void;
  nextAfter: (partId: string) => string | null;
  muted: boolean;
  toggleMute: () => void;
  bursts: XpBurst[];
  celebrating: boolean;
  setCelebrating: (v: boolean) => void;
}

const Ctx = createContext<Api | null>(null);

export function useLessonProgress() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLessonProgress must be used inside LessonProgressProvider");
  return v;
}

export function LessonProgressProvider({ lesson, children }: { lesson: Lesson; children: ReactNode }) {
  const [progress, setProgress] = useState<LessonProgress>(() => emptyProgress(0));
  const [loaded, setLoaded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [bursts, setBursts] = useState<XpBurst[]>([]);
  const [celebrating, setCelebrating] = useState(false);
  const ref = useRef(progress);
  const burstId = useRef(0);

  const challengeIds = useMemo(() => challengeParts(lesson).map((p) => p.id), [lesson]);

  // Load after mount so server and client render the same first frame.
  useEffect(() => {
    const saved = readProgress(window.localStorage, lesson.slug) ?? emptyProgress();
    ref.current = saved;
    setProgress(saved);
    setMuted(window.localStorage.getItem(SOUND_KEY) === "off");
    setLoaded(true);
  }, [lesson.slug]);

  const commit = useCallback(
    (next: LessonProgress) => {
      ref.current = next;
      setProgress(next);
      writeProgress(window.localStorage, lesson.slug, next);
    },
    [lesson.slug],
  );

  const play = useCallback(
    (s: keyof typeof sfx) => {
      if (!muted) sfx[s]();
    },
    [muted],
  );

  const burst = useCallback((amount: number) => {
    const id = ++burstId.current;
    setBursts((b) => [...b, { id, amount }]);
    window.setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1400);
  }, []);

  const complete = useCallback(
    (partId: string) => {
      const before = ref.current;
      const next = completePart(before, partId, PART_XP);
      if (next === before) return;
      const wasFinished = isFinished(before, challengeIds);
      const nowFinished = isFinished(next, challengeIds);
      if (nowFinished && !wasFinished) {
        commit({ ...next, finishedAt: Date.now() });
        markLessonDone(lesson.slug);
        play("fanfare");
        // Let the part's own success state land before the big moment.
        window.setTimeout(() => setCelebrating(true), 700);
      } else {
        commit(next);
        play("part");
      }
      burst(PART_XP);
    },
    [burst, challengeIds, commit, lesson.slug, play],
  );

  const answer = useCallback(
    (correct: boolean) => {
      commit(recordAnswer(ref.current, correct));
      play(correct ? "correct" : "wrong");
      if (correct) burst(ANSWER_XP);
    },
    [burst, commit, play],
  );

  const reset = useCallback(() => {
    commit(emptyProgress());
    markLessonDone(lesson.slug, false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [commit, lesson.slug]);

  const goTo = useCallback((partId: string) => {
    const el = document.getElementById(partId);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${partId}`);
  }, []);

  const nextAfter = useCallback(
    (partId: string) => {
      const i = lesson.parts.findIndex((p) => p.id === partId);
      return lesson.parts[i + 1]?.id ?? null;
    },
    [lesson.parts],
  );

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const v = !m;
      try {
        window.localStorage.setItem(SOUND_KEY, v ? "off" : "on");
      } catch {}
      if (!v) sfx.tap();
      return v;
    });
  }, []);

  const finished = isFinished(progress, challengeIds);
  const currentId =
    challengeIds.find((id) => !progress.done.includes(id)) ?? lesson.parts[lesson.parts.length - 1]!.id;

  const api: Api = {
    lesson,
    progress,
    loaded,
    challengeIds,
    doneCount: challengeIds.filter((id) => progress.done.includes(id)).length,
    finished,
    isDone: (id) => progress.done.includes(id) || (id === lesson.parts.at(-1)?.id && finished),
    currentId,
    complete,
    answer,
    tap: () => play("tap"),
    sound: play,
    reset,
    goTo,
    nextAfter,
    muted,
    toggleMute,
    bursts,
    celebrating,
    setCelebrating,
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
