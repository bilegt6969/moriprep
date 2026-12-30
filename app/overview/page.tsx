"use client";

import { ShareCardButton } from "@/components/share/share-card-button";
import { auth, db, doc, updateDoc } from "@/lib/firebase";
import { getUserProgress, type UserProgress } from "@/lib/dsat/questions-api";
import { getWarmupPlan } from "@/lib/dsat/warmup";
import { computeStreak, sortByNewest } from "@/lib/streak";
import {
  getUserAnswers,
  getUserProfile,
  updateUserProfile,
} from "@/lib/user-api";
import {
  CountUp,
  EASE,
  HUES,
  MpBar,
  MpEmpty,
  MpIcon,
  MpLaunch,
  MpPage,
  MpRing,
  MpSection,
  MpSegmented,
  MpSignInBanner,
  Rise,
  SPRING,
  isMathDomain,
} from "components/mp/kit";
import type { Auth } from "firebase/auth";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BookA,
  BookOpen,
  Calculator,
  CalendarDays,
  ClipboardCheck,
  Eye,
  EyeOff,
  Flame,
  Globe2,
  Lock,
  Pencil,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

// --- Types ---
interface UserData {
  name?: string;
  email?: string;
  satTestDates?: string[];
  bestTotalScore?: number;
  bestRwScore?: number;
  bestMathScore?: number;
  dailyGoal?: number;
}

interface UserAnswer {
  id: string;
  userId: string;
  domain?: string;
  category?: string;
  isCorrect: boolean;
  timestamp?: string | number | Date;
}

interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  earned: boolean;
}

interface StudyPlanItem {
  title: string;
  duration: string;
  type: string;
  href: string;
}

type Range = "7" | "30";

const accuracyColor = (a: number) =>
  a >= 80 ? HUES.green.c : a >= 60 ? HUES.yellow.c : HUES.orange.c;

// Cross-fade used when a value swaps into its inline editor and back
const swap = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
  transition: { duration: 0.18, ease: EASE },
} as const;

// --- Dates ---
const DAY_MS = 24 * 60 * 60 * 1000;
const DISMISS_KEY = "dismissedExamDatePopup";

const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

const parseLocalDate = (input: string | Date): Date | null => {
  if (input instanceof Date) return isNaN(input.getTime()) ? null : input;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
  const d = m
    ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0)
    : new Date(input);
  return isNaN(d.getTime()) ? null : d;
};

const getDaysUntil = (exam: Date) =>
  Math.round(
    (startOfDay(exam).getTime() - startOfDay(new Date()).getTime()) / DAY_MS,
  );

const pickNextExamDate = (dates?: string[]) => {
  const parsed = (dates || [])
    .map(parseLocalDate)
    .filter((d): d is Date => d !== null)
    .map((date) => ({ date, days: getDaysUntil(date) }));
  if (!parsed.length) return null;
  const upcoming = parsed
    .filter((p) => p.days >= 0)
    .sort((a, b) => a.days - b.days);
  if (upcoming.length) return { ...upcoming[0], isPast: false };
  const latest = parsed.sort((a, b) => b.days - a.days)[0];
  return { ...latest, isPast: true };
};

const SAT_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Typical international Digital SAT months. Exact days change every year,
// so the picker labels these as approximate and the date input stays exact.
const generateFutureSATDates = (): { label: string; value: string }[] => {
  const now = new Date();
  const y = now.getFullYear();
  const rawDates = [
    { year: y, month: 2, day: 9 },
    { year: y, month: 4, day: 4 },
    { year: y, month: 5, day: 6 },
    { year: y, month: 7, day: 22 },
    { year: y, month: 8, day: 12 },
    { year: y, month: 9, day: 3 },
    { year: y, month: 10, day: 7 },
    { year: y, month: 11, day: 5 },
    { year: y + 1, month: 2, day: 6 },
    { year: y + 1, month: 4, day: 1 },
    { year: y + 1, month: 5, day: 5 },
  ];
  return rawDates
    .filter((s) => getDaysUntil(new Date(s.year, s.month, s.day, 12)) >= 0)
    .slice(0, 8)
    .map((s) => ({
      label: `${SAT_MONTHS[s.month]} ${s.day}, ${s.year}`,
      value: `${s.year}-${String(s.month + 1).padStart(2, "0")}-${String(
        s.day,
      ).padStart(2, "0")}`,
    }));
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
};

// --- Small pieces ---
function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="mp-press grid h-8 w-8 place-items-center rounded-full bg-white text-[var(--mp-muted)] shadow-[0_0_0_1px_var(--mp-line)] outline-none hover:text-[var(--mp-ink)] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
    >
      {children}
    </button>
  );
}

function CardHead({
  icon,
  hue,
  label,
  children,
}: {
  icon: typeof Flame;
  hue: keyof typeof HUES;
  label: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <MpIcon icon={icon} hue={hue} size={28} />
        <p
          className="text-[14px] font-semibold tracking-[-0.01em]"
          style={{ color: hue === "yellow" ? HUES[hue].d : HUES[hue].c }}
        >
          {label}
        </p>
      </div>
      {children}
    </div>
  );
}

export default function OverviewPage() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userData, setUserData] = useState<UserData | null>(null);

  const [timeToExam, setTimeToExam] = useState<{
    days: number;
    examDate: Date;
  } | null>(null);
  const [isEditingExamDate, setIsEditingExamDate] = useState(false);
  const [newExamDate, setNewExamDate] = useState<string>("");
  const [examError, setExamError] = useState<string | null>(null);
  const [isEditingScore, setIsEditingScore] = useState(false);
  const [newScore, setNewScore] = useState<string>("");
  const [scoreError, setScoreError] = useState<string | null>(null);

  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [userProgress, setUserProgress] = useState<UserProgress[]>([]);
  const [dailyGoal, setDailyGoal] = useState<number>(10);
  const [showExamDatePopup, setShowExamDatePopup] = useState(false);
  const [isSavingExamDate, setIsSavingExamDate] = useState(false);

  const [hideScore, setHideScore] = useState(false);
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [newGoal, setNewGoal] = useState<string>("");
  const [range, setRange] = useState<Range>("30");
  const [hover, setHover] = useState<number | null>(null);

  const warmupPlan = useMemo(
    () => getWarmupPlan(userProgress, userAnswers),
    [userProgress, userAnswers],
  );
  const warmupHref = useMemo(() => {
    const params = new URLSearchParams({
      warmup: "1",
      warmupCount: String(warmupPlan.questionCount),
      domains: warmupPlan.domains.join(","),
    });
    if (warmupPlan.skills.length > 0) {
      params.set("skills", warmupPlan.skills.join(","));
    }
    if (warmupPlan.priorityQuestionIds.length > 0) {
      params.set("priority", warmupPlan.priorityQuestionIds.join(","));
    }
    return `/question-rush/rw?${params.toString()}`;
  }, [warmupPlan]);

  const applyExamDates = useCallback((dates?: string[]) => {
    const next = pickNextExamDate(dates);
    if (!next) {
      setTimeToExam(null);
      return;
    }
    setTimeToExam({ days: Math.max(0, next.days), examDate: next.date });

    if (next.isPast) {
      let dismissedAt = 0;
      try {
        dismissedAt = Number(localStorage.getItem(DISMISS_KEY)) || 0;
      } catch {}
      const recentlyDismissed =
        dismissedAt > 0 && Date.now() - dismissedAt < DAY_MS;
      if (!recentlyDismissed) setShowExamDatePopup(true);
    } else {
      setShowExamDatePopup(false);
      try {
        localStorage.removeItem(DISMISS_KEY);
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (!auth) {
      setIsLoading(false);
      return;
    }
    const unsubscribe = (auth as Auth).onAuthStateChanged((user) => {
      setIsAuthenticated(!!user);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    try {
      const cached = localStorage.getItem("cachedUserData");
      if (cached) setUserData(JSON.parse(cached));
    } catch (e) {
      console.error("Error parsing cached user data:", e);
    }

    const fetchUserData = async () => {
      try {
        const data = await getUserProfile();
        if (data) {
          setUserData(data);
          localStorage.setItem("cachedUserData", JSON.stringify(data));
          applyExamDates(data.satTestDates);
          setDailyGoal(data.dailyGoal || 10);
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    const fetchUserAnswers = async () => {
      try {
        // Firestore returns answers unordered; everything below assumes newest first.
        const answers = sortByNewest<UserAnswer>(
          await getUserAnswers(),
          (a) => a.timestamp,
        );
        setUserAnswers(answers);
      } catch (error) {
        console.error("Error fetching user answers:", error);
      }
    };

    const fetchProgress = async () => {
      try {
        setUserProgress(await getUserProgress());
      } catch (error) {
        console.error("Error fetching user progress:", error);
      }
    };

    fetchUserData();
    fetchUserAnswers();
    fetchProgress();
  }, [isAuthenticated, applyExamDates]);

  // --- Derived ---
  const totalQuestions = userAnswers.length;
  const practiceStreak = useMemo(
    () => computeStreak(userAnswers.map((a) => a.timestamp)),
    [userAnswers],
  );
  const weeklyQuestions = useMemo(() => {
    const weekAgo = Date.now() - 7 * DAY_MS;
    return userAnswers.filter(
      (a) => a.timestamp && new Date(a.timestamp).getTime() >= weekAgo,
    ).length;
  }, [userAnswers]);
  const correctCount = useMemo(
    () => userAnswers.filter((a) => a.isCorrect).length,
    [userAnswers],
  );

  const badges = useMemo((): Badge[] => {
    const n = totalQuestions;
    const s = practiceStreak;
    return [
      { id: "first_10", name: "First Steps", icon: "🎯", description: "Answer 10 questions", earned: n >= 10 },
      { id: "half_century", name: "Half Century", icon: "🏅", description: "Answer 50 questions", earned: n >= 50 },
      { id: "century", name: "Century", icon: "💯", description: "Answer 100 questions", earned: n >= 100 },
      { id: "streak_3", name: "3-Day Streak", icon: "🔥", description: "Practice 3 days in a row", earned: s >= 3 },
      { id: "streak_7", name: "Week Warrior", icon: "⚡", description: "Practice 7 days in a row", earned: s >= 7 },
      { id: "streak_30", name: "Monthly Master", icon: "👑", description: "Practice 30 days in a row", earned: s >= 30 },
      {
        id: "accuracy_master",
        name: "Sharpshooter",
        icon: "🎯",
        description: "80%+ accuracy over 20+ answers",
        earned: correctCount >= 20 && n > 0 && correctCount / n >= 0.8,
      },
    ];
  }, [totalQuestions, practiceStreak, correctCount]);

  const domainStats = useMemo(() => {
    if (!userAnswers.length) return [];
    const stats: Record<string, { correct: number; total: number }> = {};
    userAnswers.forEach((answer) => {
      const domain = answer.domain || "General";
      stats[domain] ??= { correct: 0, total: 0 };
      stats[domain].total++;
      if (answer.isCorrect) stats[domain].correct++;
    });
    return Object.entries(stats)
      .map(([domain, s]) => ({
        domain,
        math: isMathDomain(domain),
        accuracy: (s.correct / s.total) * 100,
        share: (s.total / userAnswers.length) * 100,
        total: s.total,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [userAnswers]);

  const weakest = useMemo(
    () =>
      [...domainStats]
        .filter((d) => d.total >= 3)
        .sort((a, b) => a.accuracy - b.accuracy)[0],
    [domainStats],
  );

  const practice30 = useMemo(() => {
    const counts: Record<string, number> = {};
    userAnswers.forEach((answer) => {
      if (!answer.timestamp) return;
      const key = new Date(answer.timestamp).toDateString();
      counts[key] = (counts[key] || 0) + 1;
    });
    const days: { date: string; count: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toDateString();
      days.push({ date: key, count: counts[key] || 0 });
    }
    return days;
  }, [userAnswers]);

  const studyPlan = useMemo((): StudyPlanItem[] => {
    const hour = new Date().getHours();
    const focus = weakest?.domain ?? "Reading & Writing";
    const focusHref = weakest?.math ? "/question-rush/math" : warmupHref;
    if (hour < 12) {
      return [
        { title: `Practice ${focus}`, duration: "15 min", type: "Practice", href: focusHref },
        { title: "Review mistakes", duration: "10 min", type: "Review", href: "/history" },
        { title: "Quick vocab drill", duration: "5 min", type: "Drill", href: "/vocabulary" },
      ];
    }
    if (hour < 18) {
      return [
        { title: "Today's daily mix", duration: "25 min", type: "Practice", href: "/question-rush/daily" },
        { title: "Analyze weak areas", duration: "15 min", type: "Analysis", href: "/analytics" },
        { title: "Quick vocab drill", duration: "5 min", type: "Drill", href: "/vocabulary" },
      ];
    }
    return [
      { title: "Light review session", duration: "20 min", type: "Review", href: "/history" },
      { title: "Study flashcards", duration: "10 min", type: "Study", href: "/vocabulary" },
      { title: `Warm up on ${focus}`, duration: "5 min", type: "Practice", href: focusHref },
    ];
  }, [weakest, warmupHref]);

  // --- Mutations ---
  const handleExamDateUpdate = async (
    dateInput: string = newExamDate,
  ): Promise<boolean> => {
    const user = auth?.currentUser;
    if (!user || !db || isSavingExamDate) return false;
    if (!dateInput) {
      setExamError("Pick a date first.");
      return false;
    }
    const examDate = parseLocalDate(dateInput);
    if (!examDate || getDaysUntil(examDate) < 0) {
      setExamError("That date has already passed.");
      return false;
    }

    setIsSavingExamDate(true);
    setExamError(null);
    try {
      const iso = examDate.toISOString();
      await updateDoc(doc(db, "users", user.uid), { satTestDates: [iso] });
      const updated: UserData = { ...(userData || {}), satTestDates: [iso] };
      setUserData(updated);
      try {
        localStorage.setItem("cachedUserData", JSON.stringify(updated));
      } catch {}
      applyExamDates([iso]);
      setShowExamDatePopup(false);
      setIsEditingExamDate(false);
      setNewExamDate("");
      return true;
    } catch (error) {
      console.error("Error updating exam date:", error);
      setExamError("Couldn't save. Try again.");
      return false;
    } finally {
      setIsSavingExamDate(false);
    }
  };

  const handleScoreUpdate = async () => {
    if (!auth?.currentUser) return;
    const trimmed = newScore.trim();
    const scoreValue = /^\d{3,4}$/.test(trimmed) ? Number(trimmed) : Number.NaN;
    if (
      !Number.isInteger(scoreValue) ||
      scoreValue < 400 ||
      scoreValue > 1600 ||
      scoreValue % 10 !== 0
    ) {
      setScoreError("Enter a score from 400 to 1600, like 1350.");
      return;
    }
    try {
      await updateUserProfile({ bestTotalScore: scoreValue });
      setUserData({ ...userData, bestTotalScore: scoreValue });
      setIsEditingScore(false);
      setNewScore("");
      setScoreError(null);
    } catch (error) {
      console.error("Error updating score:", error);
      setScoreError("Couldn't save. Try again.");
    }
  };

  const handleGoalUpdate = async () => {
    if (!auth?.currentUser) return;
    const goalValue = parseInt(newGoal, 10);
    if (isNaN(goalValue) || goalValue <= 0 || goalValue > 500) return;
    try {
      await updateUserProfile({ dailyGoal: goalValue });
      setDailyGoal(goalValue);
      setIsEditingGoal(false);
      setNewGoal("");
    } catch (error) {
      console.error("Error updating daily goal:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-[1120px] pt-6" aria-busy="true">
        <div className="h-4 w-40 animate-pulse rounded-full bg-[#f5f5f7]" />
        <div className="mt-4 h-14 w-full max-w-xl animate-pulse rounded-2xl bg-[#f5f5f7]" />
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="h-72 animate-pulse rounded-[28px] bg-[#f5f5f7] md:col-span-6" />
          <div className="h-72 animate-pulse rounded-[28px] bg-[#f5f5f7] md:col-span-3" />
          <div className="h-72 animate-pulse rounded-[28px] bg-[#f5f5f7] md:col-span-3" />
        </div>
      </div>
    );
  }

  // Most profiles have no name of their own yet; the sign-in name is the
  // next best thing. Never greet anyone by their email address.
  const userName =
    userData?.name?.trim().split(/\s+/)[0] ||
    auth?.currentUser?.displayName?.trim().split(/\s+/)[0] ||
    null;
  const rw = userData?.bestRwScore;
  const math = userData?.bestMathScore;
  const bestScore =
    userData?.bestTotalScore || (rw && math ? rw + math : null);

  const todayCount = practice30[practice30.length - 1]?.count ?? 0;
  const goalProgress = dailyGoal > 0 ? Math.min(1, todayCount / dailyGoal) : 0;
  const remaining = Math.max(0, dailyGoal - todayCount);

  const chartDays = practice30.slice(-Number(range));
  const chartTotal = chartDays.reduce((sum, d) => sum + d.count, 0);
  const chartMax = Math.max(...chartDays.map((d) => d.count), dailyGoal, 1);
  const goalPct = (dailyGoal / chartMax) * 100;
  const hovered = hover !== null ? chartDays[hover] : null;
  const shortDate = (s: string) =>
    new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const last7 = practice30.slice(-7);

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const examLabel = timeToExam
    ? timeToExam.examDate.toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const lede =
    practiceStreak >= 3
      ? `${practiceStreak} days in a row. Keep the streak alive.`
      : totalQuestions >= 10
        ? `${totalQuestions.toLocaleString()} questions answered so far. Every one counts.`
        : isAuthenticated
          ? "A few questions a day adds up fast. Start with today's warmup."
          : "Free Digital SAT practice with real-format questions and instant explanations.";

  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <MpPage>
      {!isAuthenticated && <MpSignInBanner what="your streak, scores and progress" />}

      {/* ---------- Hero ---------- */}
      <Rise as="header" className="mb-10 flex items-end justify-between gap-6 md:mb-14">
        <div className="min-w-0">
          <p className="mp-eyebrow mb-3" style={{ color: HUES.blue.c }}>
            {todayLabel}
          </p>
          <h1 className="mp-display">
            {userName ? `${getGreeting()}, ${userName}.` : `${getGreeting()}.`}
          </h1>
          <p className="mp-lede mt-4 max-w-[34rem]">{lede}</p>
          <div className="mt-7 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/question-rush?configure=rw")}
              className="mp-btn mp-btn--ink mp-press"
            >
              Start practicing
            </button>
            <Link href={warmupHref} className="mp-btn mp-btn--soft mp-press">
              <Zap className="h-4 w-4" style={{ color: HUES.orange.c }} fill={HUES.orange.c} />
              5-minute warmup
            </Link>
            <Link href="/question-rush/daily" className="mp-btn mp-btn--soft mp-press">
              Today&apos;s mix
            </Link>
          </div>
        </div>
        <img
          src="/character/moriprep.png"
          alt=""
          className="pointer-events-none hidden w-[220px] shrink-0 select-none object-contain lg:block xl:w-[260px]"
        />
      </Rise>

      {/* ---------- Today / exam / score ---------- */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        <Rise className="mp-card flex flex-col gap-6 sm:flex-row sm:items-center md:col-span-2 lg:col-span-6">
          <div className="flex min-w-0 flex-1 flex-col self-stretch">
            <CardHead icon={Target} hue="green" label="Today's goal" />
            <h2 className="mt-6 text-[40px] font-semibold leading-[1.02] tracking-[-0.045em] md:text-[48px]">
              {remaining > 0 ? (
                <>
                  <CountUp value={remaining} /> to go.
                </>
              ) : (
                "Goal reached."
              )}
            </h2>
            <p className="mt-2 text-[15px] text-[var(--mp-muted)]">
              {todayCount} of {dailyGoal} questions today.{" "}
              {remaining > 0 ? "You've got this." : "Anything more is a bonus."}
            </p>
            <div className="mt-auto min-h-[46px] pt-6">
              <AnimatePresence mode="wait" initial={false}>
                {isEditingGoal ? (
                  <motion.form
                    key="edit"
                    {...swap}
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleGoalUpdate();
                    }}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <label className="sr-only" htmlFor="goal-input">
                      Daily goal
                    </label>
                    <input
                      id="goal-input"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={500}
                      value={newGoal}
                      onChange={(e) => setNewGoal(e.target.value)}
                      placeholder={String(dailyGoal)}
                      className="mp-input w-24"
                      autoFocus
                    />
                    <button type="submit" className="mp-btn mp-btn--ink mp-btn--sm mp-press">
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingGoal(false);
                        setNewGoal("");
                      }}
                      className="mp-btn mp-btn--white mp-btn--sm mp-press"
                    >
                      Cancel
                    </button>
                  </motion.form>
                ) : (
                  <motion.div key="view" {...swap} className="flex flex-wrap items-center gap-2">
                    <Link href="/question-rush/daily" className="mp-btn mp-btn--ink mp-btn--sm mp-press">
                      Continue
                    </Link>
                    {isAuthenticated && (
                      <button
                        type="button"
                        onClick={() => setIsEditingGoal(true)}
                        className="mp-btn mp-btn--white mp-btn--sm mp-press"
                      >
                        Edit goal
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          <div className="self-center">
            <MpRing value={goalProgress} hue="green" size={168} stroke={16}>
              <div>
                <CountUp
                  value={Math.round(goalProgress * 100)}
                  suffix="%"
                  className="mp-num block text-[36px]"
                />
                <span className="mt-1 block text-[12px] text-[var(--mp-muted)]">of goal</span>
              </div>
            </MpRing>
          </div>
        </Rise>

        {/* Exam countdown */}
        <Rise className="mp-card flex flex-col lg:col-span-3">
          <CardHead icon={CalendarDays} hue="blue" label="Exam in">
            {isAuthenticated && !isEditingExamDate && (
              <IconButton label="Change exam date" onClick={() => setIsEditingExamDate(true)}>
                <Pencil className="h-3.5 w-3.5" />
              </IconButton>
            )}
          </CardHead>
          <div className="mt-auto pt-10">
            <AnimatePresence mode="wait" initial={false}>
              {isEditingExamDate ? (
                <motion.form
                  key="edit"
                  {...swap}
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleExamDateUpdate();
                  }}
                  className="flex flex-col gap-2.5"
                >
                  <label className="sr-only" htmlFor="exam-input">
                    Exam date
                  </label>
                  <input
                    id="exam-input"
                    type="date"
                    value={newExamDate}
                    onChange={(e) => {
                      setNewExamDate(e.target.value);
                      setExamError(null);
                    }}
                    className="mp-input"
                  />
                  {examError && (
                    <p role="alert" className="text-[13px] font-medium text-[var(--mp-red)]">
                      {examError}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <button type="submit" disabled={isSavingExamDate} className="mp-btn mp-btn--ink mp-btn--sm mp-press">
                      {isSavingExamDate ? "Saving…" : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingExamDate(false);
                        setNewExamDate("");
                        setExamError(null);
                      }}
                      className="mp-btn mp-btn--white mp-btn--sm mp-press"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.form>
              ) : (
                <motion.div key="view" {...swap}>
                  <div className="flex items-baseline gap-1.5">
                    <span className="mp-num text-[64px]" style={{ color: timeToExam ? HUES.blue.c : undefined }}>
                      {timeToExam ? <CountUp value={timeToExam.days} /> : <span className="font-medium text-[var(--mp-faint)]">–</span>}
                    </span>
                    <span className="text-[15px] font-medium text-[var(--mp-muted)]">
                      {timeToExam?.days === 1 ? "day" : "days"}
                    </span>
                  </div>
                  <p className="mt-2 text-[14px] text-[var(--mp-muted)]">
                    {examLabel ?? (isAuthenticated ? "Set your test date." : "Sign in to set a date.")}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Rise>

        {/* Best score */}
        <Rise className="mp-card flex flex-col lg:col-span-3">
          <CardHead icon={Trophy} hue="purple" label="Best score">
            {isAuthenticated && (
              <div className="flex items-center gap-1.5">
                <IconButton
                  label={hideScore ? "Show score" : "Hide score"}
                  onClick={() => setHideScore((v) => !v)}
                >
                  {hideScore ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </IconButton>
                {!isEditingScore && (
                  <IconButton label="Edit score" onClick={() => setIsEditingScore(true)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </IconButton>
                )}
              </div>
            )}
          </CardHead>
          <div className="mt-auto pt-8">
            <AnimatePresence mode="wait" initial={false}>
              {isEditingScore ? (
                <motion.form
                  key="edit"
                  {...swap}
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleScoreUpdate();
                  }}
                  className="flex flex-col gap-2.5"
                >
                  <label className="sr-only" htmlFor="score-input">
                    Best total score
                  </label>
                  <input
                    id="score-input"
                    type="number"
                    inputMode="numeric"
                    min={400}
                    max={1600}
                    step={10}
                    value={newScore}
                    onChange={(e) => {
                      setNewScore(e.target.value);
                      setScoreError(null);
                    }}
                    placeholder="1600"
                    className="mp-input"
                    autoFocus
                  />
                  {scoreError && (
                    <p role="alert" className="text-[13px] font-medium text-[var(--mp-red)]">
                      {scoreError}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <button type="submit" className="mp-btn mp-btn--ink mp-btn--sm mp-press">
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingScore(false);
                        setNewScore("");
                        setScoreError(null);
                      }}
                      className="mp-btn mp-btn--white mp-btn--sm mp-press"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.form>
              ) : (
                <motion.div key="view" {...swap}>
                  <div className="flex items-baseline gap-1.5">
                    <span className="mp-num text-[56px]" style={{ color: bestScore && !hideScore ? HUES.purple.c : undefined }}>
                      {hideScore ? "••••" : bestScore ? <CountUp value={bestScore} grouping={false} /> : <span className="font-medium text-[var(--mp-faint)]">–</span>}
                    </span>
                    <span className="text-[15px] font-medium text-[var(--mp-muted)]">/1600</span>
                  </div>
                  <div className="mt-5 space-y-3">
                    {[
                      { label: "Reading & Writing", value: rw, hue: "green" as const },
                      { label: "Math", value: math, hue: "blue" as const },
                    ].map((row, i) => (
                      <div key={row.label}>
                        <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
                          <span className="text-[var(--mp-muted)]">{row.label}</span>
                          <span className="font-semibold tabular-nums">
                            {hideScore ? "•••" : row.value || "—"}
                          </span>
                        </div>
                        <MpBar
                          value={hideScore || !row.value ? 0 : row.value / 800}
                          hue={row.hue}
                          delay={0.3 + i * 0.08}
                          className="!h-1.5"
                        />
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Rise>

        {/* Streak */}
        <Rise className="mp-card flex flex-col lg:col-span-4">
          <CardHead icon={Flame} hue="orange" label="Streak">
            {practiceStreak >= 2 && (
              <ShareCardButton
                className="mp-btn mp-btn--soft mp-btn--sm mp-press"
                card={{
                  label: "My practice streak",
                  big: String(practiceStreak),
                  line: "days in a row",
                  progress: 1,
                  color: "#ff9f0a",
                  fileName: `moriprep-streak-${practiceStreak}`,
                }}
              />
            )}
          </CardHead>
          <div className="mt-7 flex items-baseline gap-1.5">
            <CountUp value={practiceStreak} className="mp-num text-[56px]" />
            <span className="text-[15px] font-medium text-[var(--mp-muted)]">
              {practiceStreak === 1 ? "day" : "days"}
            </span>
          </div>
          <ol className="mt-6 flex items-end justify-between" aria-label="Last 7 days">
            {last7.map((d, i) => {
              const active = d.count > 0;
              const isToday = i === last7.length - 1;
              const day = new Date(d.date);
              return (
                <li key={d.date} className="flex flex-col items-center gap-2">
                  <motion.span
                    initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ ...SPRING, delay: 0.3 + i * 0.04 }}
                    className={`grid h-8 w-8 place-items-center rounded-full ${
                      isToday ? "ring-2 ring-[var(--mp-orange)]/30 ring-offset-2 ring-offset-[var(--mp-panel)]" : ""
                    }`}
                    style={{ background: active ? HUES.orange.c : "rgba(18,18,18,0.07)" }}
                    title={`${day.toLocaleDateString(undefined, { weekday: "long" })}: ${d.count} answered`}
                  >
                    {active && <Flame className="h-3.5 w-3.5 text-white" fill="currentColor" />}
                  </motion.span>
                  <span className="text-[11px] font-medium text-[var(--mp-muted)]">
                    {day.toLocaleDateString(undefined, { weekday: "narrow" })}
                  </span>
                </li>
              );
            })}
          </ol>
        </Rise>

        {/* This week */}
        <Rise className="mp-card flex flex-col lg:col-span-4">
          <CardHead icon={Zap} hue="yellow" label="This week" />
          <div className="mt-7 flex items-baseline gap-1.5">
            <CountUp value={weeklyQuestions} className="mp-num text-[56px]" />
            <span className="text-[15px] font-medium text-[var(--mp-muted)]">questions</span>
          </div>
          <div className="mp-inset mt-auto flex items-center justify-between px-4 py-3.5">
            <span className="text-[14px] text-[var(--mp-muted)]">All time</span>
            <span className="text-[15px] font-semibold tabular-nums">
              <CountUp value={totalQuestions} />
              {totalQuestions > 0 && (
                <span className="ml-2 font-medium text-[var(--mp-muted)]">
                  {Math.round((correctCount / totalQuestions) * 100)}% correct
                </span>
              )}
            </span>
          </div>
        </Rise>

        {/* Leaderboard teaser: real rank lives on the leaderboard page */}
        <Rise className="md:col-span-2 lg:col-span-4">
          <Link
            href="/leaderboard"
            className="mp-card mp-press group flex h-full min-h-[220px] flex-col outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-yellow)]"
          >
            <CardHead icon={Trophy} hue="yellow" label="Leaderboard" />
            <p className="mt-7 text-[26px] font-semibold leading-[1.1] tracking-[-0.035em]">
              See where you rank this week.
            </p>
            <p className="mt-2 text-[14px] text-[var(--mp-muted)]">
              Every correct answer moves you up.
            </p>
            <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[14px] font-semibold" style={{ color: HUES.yellow.d }}>
              Open leaderboard
              <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-0.5">
                →
              </span>
            </span>
          </Link>
        </Rise>
      </div>

      {/* ---------- Jump back in ---------- */}
      <MpSection title="Jump back in." sub="Everything you need for the Digital SAT, and more.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MpLaunch href="/question-rush?configure=rw" hue="green" icon={BookOpen} title="Reading & Writing" desc="Four domains, every skill, instant explanations." />
          <MpLaunch href="/question-rush" hue="blue" icon={Calculator} title="Math" desc="Algebra to trigonometry, with the Desmos calculator." />
          <MpLaunch href="/question-rush/daily" hue="orange" icon={Zap} title="Daily Mix" desc="20 questions a day, 10 from each section." meta="20 a day" />
          <MpLaunch href="/practice-test" hue="purple" icon={ClipboardCheck} title="Practice Tests" desc="Full-length, timed, scored like the real thing." />
          <MpLaunch href="/vocabulary" hue="pink" icon={BookA} title="Vocabulary" desc="Spaced-repetition decks of SAT words." meta="Beta" />
          <MpLaunch href="/ielts" hue="teal" icon={Globe2} title="IELTS Academic" desc="Reading, Listening and Writing, marked as you submit." />
        </div>
      </MpSection>

      {/* ---------- Activity + plan ---------- */}
      <MpSection title="Your rhythm." sub="How much you've practiced, day by day.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="mp-card lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-baseline gap-2">
                  <CountUp value={chartTotal} className="mp-num text-[48px]" />
                  <span className="text-[15px] font-medium text-[var(--mp-muted)]">
                    in {range === "7" ? "7 days" : "30 days"}
                  </span>
                </div>
                <p className="mt-2 h-5 text-[14px] text-[var(--mp-muted)]" aria-live="polite">
                  {hovered
                    ? `${shortDate(hovered.date)}: ${hovered.count} ${hovered.count === 1 ? "question" : "questions"}`
                    : `Goal ${dailyGoal} a day · average ${(chartTotal / chartDays.length).toFixed(1)}`}
                </p>
              </div>
              <MpSegmented<Range>
                label="Chart range"
                value={range}
                onChange={(v) => {
                  setHover(null);
                  setRange(v);
                }}
                options={[
                  { value: "7", label: "7D" },
                  { value: "30", label: "30D" },
                ]}
              />
            </div>

            <div key={range} className="relative mt-8 h-44" onMouseLeave={() => setHover(null)}>
              <div
                className="pointer-events-none absolute inset-x-0 border-t border-dashed border-black/15"
                style={{ bottom: `${goalPct}%` }}
              >
                <span className="absolute -top-5 right-0 text-[11px] font-semibold" style={{ color: HUES.green.c }}>
                  Goal
                </span>
              </div>
              <div className={`flex h-full items-end ${range === "7" ? "gap-3" : "gap-[3px]"}`}>
                {chartDays.map((d, i) => {
                  const hit = d.count >= dailyGoal;
                  return (
                    <button
                      type="button"
                      key={d.date}
                      aria-label={`${shortDate(d.date)}: ${d.count} questions`}
                      className="flex h-full flex-1 items-end outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
                      onMouseEnter={() => setHover(i)}
                      onFocus={() => setHover(i)}
                      onClick={() => setHover(i)}
                    >
                      <motion.span
                        className={`block w-full ${range === "7" ? "rounded-[10px]" : "rounded-[4px]"}`}
                        style={{
                          background: d.count === 0 ? "rgba(18,18,18,0.08)" : hit ? HUES.green.c : HUES.blue.c,
                          transformOrigin: "bottom",
                          height: `${Math.max((d.count / chartMax) * 100, 3)}%`,
                        }}
                        initial={reduce ? false : { scaleY: 0 }}
                        animate={{
                          scaleY: 1,
                          opacity: hover === null || hover === i ? 1 : 0.35,
                        }}
                        transition={{
                          scaleY: { duration: 0.6, ease: EASE, delay: i * 0.012 },
                          opacity: { duration: 0.15 },
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-3 flex justify-between text-[12px] text-[var(--mp-muted)]">
              <span>{chartDays[0] ? shortDate(chartDays[0].date) : ""}</span>
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: HUES.blue.c }} /> Practiced
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: HUES.green.c }} /> Hit goal
                </span>
              </span>
              <span>Today</span>
            </div>
          </div>

          <div className="mp-card lg:col-span-4">
            <p className="mp-h3">Recommended today</p>
            <p className="mt-1 text-[14px] text-[var(--mp-muted)]">Matched to the time of day.</p>
            <ul className="mt-5 space-y-2">
              {studyPlan.map((p) => (
                <li key={p.title}>
                  <Link
                    href={p.href}
                    className="mp-inset mp-press flex items-center justify-between gap-3 px-4 py-3.5 outline-none hover:shadow-[0_0_0_1px_rgba(18,18,18,0.12)] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold tracking-[-0.01em]">{p.title}</span>
                      <span className="mt-0.5 block text-[13px] text-[var(--mp-muted)]">{p.type}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-[var(--mp-panel)] px-2.5 py-1 text-[12px] font-semibold text-[var(--mp-muted)]">
                      {p.duration}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </MpSection>

      {/* ---------- Domains + recent ---------- */}
      <MpSection title="What to work on." sub="Accuracy by domain, weakest first in the recommendation.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="mp-card lg:col-span-7">
            {domainStats.length > 0 ? (
              <>
                <ul className="space-y-5">
                  {domainStats.map((row, i) => (
                    <li key={row.domain}>
                      <div className="mb-2 flex items-end justify-between gap-4">
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-semibold tracking-[-0.01em]">{row.domain}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[var(--mp-muted)]">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ background: row.math ? HUES.blue.c : HUES.green.c }}
                            />
                            {row.math ? "Math" : "Reading & Writing"} · {row.total} answered
                          </p>
                        </div>
                        <span className="mp-num text-[24px]" style={{ color: accuracyColor(row.accuracy) }}>
                          {Math.round(row.accuracy)}%
                        </span>
                      </div>
                      <MpBar value={row.accuracy / 100} color={accuracyColor(row.accuracy)} delay={0.2 + i * 0.06} />
                    </li>
                  ))}
                </ul>
                {weakest && (
                  <Link
                    href={weakest.math ? "/question-rush/math" : warmupHref}
                    className="mp-inset mp-press mt-6 flex items-center justify-between gap-3 px-4 py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
                  >
                    <span className="text-[14px]">
                      <span className="text-[var(--mp-muted)]">Next up: </span>
                      <span className="font-semibold">
                        {weakest.domain} ({Math.round(weakest.accuracy)}%)
                      </span>
                    </span>
                    <span aria-hidden="true" className="font-semibold" style={{ color: HUES.blue.c }}>
                      Practice →
                    </span>
                  </Link>
                )}
              </>
            ) : (
              <MpEmpty
                art="/character/student.png"
                title="No domains yet."
                body="Answer a few questions and your strengths will show up here."
                action={
                  <Link href="/question-rush" className="mp-btn mp-btn--ink mp-btn--sm mp-press">
                    Start practicing
                  </Link>
                }
              />
            )}
          </div>

          <div className="mp-card lg:col-span-5">
            <div className="mb-4 flex items-baseline justify-between">
              <p className="mp-h3">Recent answers</p>
              {userAnswers.length > 0 && (
                <Link href="/history" className="text-[14px] font-semibold hover:underline" style={{ color: HUES.blue.c }}>
                  See all
                </Link>
              )}
            </div>
            {userAnswers.length > 0 ? (
              <ul className="space-y-2">
                {userAnswers.slice(0, 6).map((answer, i) => (
                  <li key={answer.id || i} className="mp-inset flex items-center justify-between gap-3 px-4 py-3">
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: answer.isCorrect ? HUES.green.c : HUES.orange.c }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-semibold tracking-[-0.01em]">
                          {answer.category || answer.domain || "Practice question"}
                        </span>
                        <span className="block text-[12.5px] text-[var(--mp-muted)]">
                          {answer.timestamp ? new Date(answer.timestamp).toLocaleDateString() : "Recently"}
                        </span>
                      </span>
                    </span>
                    <span
                      className="shrink-0 text-[13px] font-semibold"
                      style={{ color: answer.isCorrect ? HUES.green.d : HUES.orange.d }}
                    >
                      {answer.isCorrect ? "Correct" : "Missed"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <MpEmpty
                art="/character/tutor.png"
                title="Nothing here yet."
                body="Your latest answers will show up here."
              />
            )}
          </div>
        </div>
      </MpSection>

      {/* ---------- Badges ---------- */}
      <MpSection
        title="Badges."
        sub={`${earnedCount} of ${badges.length} earned.`}
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {badges.map((b) => (
            <li
              key={b.id}
              className={`mp-card flex flex-col items-center !p-4 text-center ${b.earned ? "" : "opacity-60"}`}
            >
              <span
                className={`grid h-14 w-14 place-items-center rounded-full text-[26px] ${b.earned ? "bg-white shadow-[0_0_0_1px_var(--mp-line)]" : "bg-black/[0.05] grayscale"}`}
                aria-hidden="true"
              >
                {b.earned ? b.icon : <Lock className="h-5 w-5 text-[var(--mp-faint)]" />}
              </span>
              <p className="mt-3 text-[13.5px] font-semibold leading-tight">{b.name}</p>
              <p className="mt-1 text-[12px] leading-tight text-[var(--mp-muted)]">{b.description}</p>
              <span className="sr-only">{b.earned ? "Earned" : "Locked"}</span>
            </li>
          ))}
        </ul>
      </MpSection>

      {/* ---------- Exam date modal ---------- */}
      <AnimatePresence>
        {showExamDatePopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="mp fixed inset-0 z-[1000] flex items-center justify-center bg-black/25 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={reduce ? { opacity: 0 } : { scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { scale: 0.97, opacity: 0 }}
              transition={SPRING}
              role="dialog"
              aria-modal="true"
              aria-labelledby="exam-date-title"
              className="w-full max-w-[520px] rounded-[32px] bg-white p-7 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_30px_80px_-16px_rgba(0,0,0,0.28)] md:p-8"
            >
              <div className="mb-6 text-center">
                <MpIcon icon={CalendarDays} hue="blue" size={48} className="mx-auto mb-4" />
                <h2 id="exam-date-title" className="mp-h2">
                  When&apos;s your next SAT?
                </h2>
                <p className="mt-2 text-[15px] leading-snug text-[var(--mp-muted)]">
                  Your last test date has passed. Pick the next one so the countdown stays useful.
                </p>
              </div>
              <div className="mb-3 grid max-h-[260px] grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                {generateFutureSATDates().map((option) => (
                  <button
                    type="button"
                    key={option.value}
                    disabled={isSavingExamDate}
                    onClick={() => handleExamDateUpdate(option.value)}
                    className="mp-press rounded-2xl bg-[var(--mp-panel)] p-4 text-left text-[15px] font-semibold outline-none hover:bg-[#ececef] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] disabled:opacity-50"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="mb-5 text-center text-[12.5px] text-[var(--mp-muted)]">
                Dates are typical test days. Check the College Board for your exact date.
              </p>
              {examError && (
                <p role="alert" className="mb-3 text-center text-[13px] font-medium text-[var(--mp-red)]">
                  {examError}
                </p>
              )}
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setShowExamDatePopup(false);
                    try {
                      localStorage.setItem(DISMISS_KEY, Date.now().toString());
                    } catch {}
                  }}
                  className="mp-btn mp-btn--soft mp-press"
                >
                  Remind me later
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MpPage>
  );
}
