"use client";

import DesmosCalculator from "@/components/dsat/DesmosCalculator";
import PreviousAttempts from "@/components/dsat/PreviousAttempts";
import TestResults from "@/components/dsat/TestResults";
import { signInPath } from "@/lib/auth/messages";
import { auth } from "@/lib/firebase";
import {
  isAnswerCorrect,
  loadAttempts,
  newAttemptId,
  saveAttempt,
  type ModuleRecord,
  type TestAttempt,
} from "@/lib/test-attempts";
import { DSATQuestion } from "@/types/dsat";
import { onAuthStateChanged } from "firebase/auth";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Calculator as CalculatorIcon,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  Clock,
  Copy,
  Check,
  Highlighter,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Pause,
  Play,
  Trash2,
  Underline as UnderlineIcon,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { HUES, MpIcon, MpLaunch, MpPage, MpSection, Rise, SECTION_HUE } from "components/mp/kit";
import { ClipboardCheck, Globe2, Shuffle, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

// SAT Timing (in minutes)
const SAT_TIMING = {
  rw: {
    module1: 32,
    module2: 32,
  },
  math: {
    module1: 35,
    module2: 35,
  },
};

const AUGUST_TEST_QUESTION_COUNT = 201;
const AUGUST_TEST_DURATION_MINUTES = Math.round(
  (AUGUST_TEST_QUESTION_COUNT * 64) / 54,
);

type SectionKey = "rw" | "math";

/** One timed block of a test, in the order the student sits it. */
type TestPart = { section: SectionKey; minutes: number };

type PracticeTestItem = {
  id: string;
  name: string;
  description: string;
  questions?: number;
  parts?: TestPart[];
  comingSoon?: boolean;
};

// Available practice tests. parts mirror the runner below: the October test
// runs four timed modules, the August test one long Reading and Writing timer.
const PRACTICE_TESTS: PracticeTestItem[] = [
  {
    id: "october-sat",
    name: "October 2026 SAT",
    description:
      "Reading and Writing, then Math. The second module of each section adapts to how you did on the first.",
    questions: 98,
    parts: [
      { section: "rw", minutes: SAT_TIMING.rw.module1 },
      { section: "rw", minutes: SAT_TIMING.rw.module2 },
      { section: "math", minutes: SAT_TIMING.math.module1 },
      { section: "math", minutes: SAT_TIMING.math.module2 },
    ],
  },
  {
    id: "august-sat",
    name: "August 2026 SAT",
    description:
      "Reading and Writing questions from August 2026, in one long timed sitting.",
    questions: AUGUST_TEST_QUESTION_COUNT,
    parts: [{ section: "rw", minutes: AUGUST_TEST_DURATION_MINUTES }],
  },
  {
    id: "march-sat",
    name: "March 2024 SAT",
    description: "Official College Board practice test from March 2024.",
    comingSoon: true,
  },
  {
    id: "custom-test",
    name: "Custom Practice",
    description:
      "Build your own practice test by choosing the domains and skills.",
    comingSoon: true,
  },
];

const SECTION_LABEL: Record<SectionKey, string> = {
  rw: "Reading and Writing",
  math: "Math",
};

/** 134 -> "2 h 14 min", 45 -> "45 min". */
const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
};

type SectionName = "Reading and Writing" | "Math";

// Skeleton Loading Components
function PassageSkeletonBlock() {
  return (
    <div className="max-w-3xl mx-auto md:mx-0 space-y-5">
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-11/12" />
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-10/12" />
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-11/12" />
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-9/12" />
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-10/12" />
    </div>
  );
}

function QuestionSkeletonBlock() {
  return (
    <div className="max-w-3xl mx-auto md:mx-0">
      <div className="mb-6 space-y-3">
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-11/12" />
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-10/12" />
      </div>

      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="flex items-center gap-3 px-4 py-3 rounded-lg border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
          >
            <div className="w-7 h-7 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-11/12" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Loading a module, as Question Rush shows it. */
function SkeletonLoader() {
  return (
    <main className="mp flex min-h-dvh flex-col items-center justify-center bg-[#fbfbfc] px-4 text-center font-sans antialiased" aria-busy="true">
      <img src="/character/moriprep.png" alt="" className="h-auto w-[180px]" />
      <p className="mp-h3 mt-6">Getting your module ready…</p>
      <p className="mt-1 text-[14px] text-[var(--mp-muted)]">The clock starts when the first question appears.</p>
    </main>
  );
}

function StateScreen({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <main className="mp flex min-h-dvh flex-col items-center justify-center bg-[#fbfbfc] px-4 text-center font-sans antialiased">
      <img src="/character/student.png" alt="" className="h-24 w-auto" />
      <p className="mp-h3 mt-5 max-w-md">{title}</p>
      {action && onAction && (
        <button type="button" onClick={onAction} className="mp-btn mp-btn--ink mp-press mt-6">
          {action}
        </button>
      )}
    </main>
  );
}

/** One full test, laid out like a Question Rush section card. */
function PracticeTestCard({
  test,
  onStart,
}: {
  test: PracticeTestItem;
  onStart: () => void;
}) {
  const parts = test.parts ?? [];
  const totalMinutes = parts.reduce((sum, part) => sum + part.minutes, 0);
  const bySection = (["rw", "math"] as SectionKey[])
    .map((section) => ({
      section,
      minutes: parts.filter((p) => p.section === section).reduce((n, p) => n + p.minutes, 0),
      modules: parts.filter((p) => p.section === section).length,
    }))
    .filter((g) => g.minutes > 0);
  const titleId = `${test.id}-title`;

  return (
    <Rise as="article" className="mp-card flex flex-col">
      <div className="flex items-center gap-3">
        <MpIcon icon={ClipboardCheck} hue="purple" size={40} />
        <h2 id={titleId} className="text-[22px] font-semibold tracking-[-0.03em]">
          {test.name}
        </h2>
      </div>
      <div className="mt-8 flex items-baseline gap-2">
        <span className="mp-num text-[56px] md:text-[64px]">{test.questions}</span>
        <span className="text-[15px] font-medium text-[var(--mp-muted)]">questions</span>
      </div>
      <p className="mt-2 max-w-[38ch] text-[15px] leading-snug text-[var(--mp-muted)]">
        {test.description}
      </p>

      {/* The clock, split by module and coloured by section. */}
      <div className="mt-6">
        <div className="flex h-2.5 gap-[3px] overflow-hidden rounded-full" aria-hidden="true">
          {parts.map((part, i) => (
            <span
              key={i}
              className="h-full first:rounded-l-full last:rounded-r-full"
              style={{ flexGrow: part.minutes, flexBasis: 0, background: HUES[SECTION_HUE[part.section]].c }}
            />
          ))}
        </div>
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[var(--mp-muted)]">
          {bySection.map((g) => (
            <li key={g.section} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: HUES[SECTION_HUE[g.section]].c }} />
              {SECTION_LABEL[g.section]}
              <span className="font-semibold tabular-nums text-[var(--mp-ink)]">
                {formatDuration(g.minutes)}
              </span>
              {g.modules > 1 && <span>in {g.modules} modules</span>}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-8">
        <button
          type="button"
          onClick={onStart}
          aria-describedby={titleId}
          className="mp-btn mp-btn--ink mp-press"
        >
          Start test
        </button>
        <span className="text-[13px] text-[var(--mp-muted)]">
          {formatDuration(totalMinutes)} on the clock
        </span>
      </div>
    </Rise>
  );
}

function PracticeTestSelection() {
  const router = useRouter();
  const available = PRACTICE_TESTS.filter((t) => !t.comingSoon);
  const soon = PRACTICE_TESTS.filter((t) => t.comingSoon);
  const first = available[0];

  return (
    <MpPage>
      <Rise as="header" className="mb-10 flex items-end justify-between gap-6 md:mb-14">
        <div className="min-w-0 max-w-[44rem]">
          <p className="mp-eyebrow mb-3" style={{ color: HUES.purple.c }}>
            Practice Test
          </p>
          <h1 className="mp-display">Test day, before test day.</h1>
          <p className="mp-lede mt-4 max-w-[34rem]">
            Full-length, timed practice that feels like the real thing: two adaptive modules per
            section, the Desmos calculator, and a scaled score at the end.
          </p>
          {first && (
            <div className="mt-7 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => router.push(`/practice-test?test=${first.id}`)}
                className="mp-btn mp-btn--ink mp-press"
              >
                <Play className="h-4 w-4" fill="currentColor" />
                Start the {first.name}
              </button>
              <a href="#previous-attempts" className="mp-btn mp-btn--soft mp-press">
                Your past results
              </a>
            </div>
          )}
        </div>
        <img
          src="/character/yoga-horse.png"
          alt=""
          className="pointer-events-none hidden w-[170px] shrink-0 select-none object-contain lg:block"
        />
      </Rise>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {available.map((test) => (
          <PracticeTestCard
            key={test.id}
            test={test}
            onStart={() => router.push(`/practice-test?test=${test.id}`)}
          />
        ))}
      </div>

      <Rise className="mt-12 md:mt-16">
        <PreviousAttempts />
      </Rise>

      <MpSection title="On the way." sub="New tests land here as soon as they're ready.">
        <ul className="overflow-hidden rounded-[22px] bg-white shadow-[0_0_0_1px_var(--mp-line)]">
          {soon.map((test) => (
            <li
              key={test.id}
              className="flex flex-col gap-1 border-t border-[var(--mp-line)] px-5 py-4 first:border-t-0 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
            >
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tracking-[-0.01em]">{test.name}</p>
                <p className="mt-0.5 text-[14px] leading-snug text-[var(--mp-muted)]">
                  {test.description}
                </p>
              </div>
              <span className="mp-chip shrink-0 bg-[var(--mp-panel)] text-[var(--mp-muted)]">
                Coming soon
              </span>
            </li>
          ))}
        </ul>
      </MpSection>

      <MpSection title="More ways to practice.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MpLaunch href="/question-rush" hue="orange" icon={Zap} title="Question Rush" desc="Every skill on the test, one question at a time." />
          <MpLaunch href="/question-rush/daily" hue="green" icon={Shuffle} title="Daily Mix" desc="20 questions a day, 10 from each section." meta="20 a day" />
          <MpLaunch href="/ielts" hue="teal" icon={Globe2} title="IELTS Academic" desc="Cambridge Reading tests, Listening and Writing, banded as you finish." />
        </div>
      </MpSection>
    </MpPage>
  );
}

export default function PracticeTestPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const testId = searchParams.get("test");
  const attemptId = searchParams.get("attempt");

  const [user, setUser] = useState<any>(null);
  // Derived from the URL so client-side navigation (e.g. View analysis) always updates the page.
  const showSelection = !testId && !attemptId;
  const [questions, setQuestions] = useState<DSATQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<number, string>
  >({});
  const [selectedSection, setSelectedSection] = useState<SectionName>(
    "Reading and Writing",
  );
  const [timeRemaining, setTimeRemaining] = useState(
    SAT_TIMING.rw.module1 * 60,
  );
  const [module, setModule] = useState<1 | 2>(1);
  const [module2Difficulty, setModule2Difficulty] = useState<
    "Easy" | "Hard" | "Medium" | null
  >(null);
  const [isTimeUp, setIsTimeUp] = useState(false);
  const [isTimerPaused, setIsTimerPaused] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [finishedAttempt, setFinishedAttempt] = useState<TestAttempt | null>(
    null,
  );
  const [viewedAttempt, setViewedAttempt] = useState<
    TestAttempt | "missing" | null
  >(null);
  const [isLoading, setIsLoading] = useState(false);

  const [selectedAnswer, setSelectedAnswer] = useState<string>("");
  const [highlightedAnswer, setHighlightedAnswer] = useState<string>("");
  const [isCrossOutMode, setIsCrossOutMode] = useState(false);
  const [isTimerHidden, setIsTimerHidden] = useState(false);
  const [eliminatedChoices, setEliminatedChoices] = useState<Set<string>>(
    new Set(),
  );
  const [showCalculator, setShowCalculator] = useState(false);
  const [markedQuestions, setMarkedQuestions] = useState<Set<string>>(
    new Set(),
  );
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showDirections, setShowDirections] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // The test screen is light only; this clears any saved dark setting.
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isHighlightActive, setIsHighlightActive] = useState(true);
  const [highlightMenu, setHighlightMenu] = useState({
    visible: false,
    x: 0,
    y: 0,
  });
  const [showUnderlineSubmenu, setShowUnderlineSubmenu] = useState(false);
  const [activeHighlightColor, setActiveHighlightColor] =
    useState("bg-blue-200/80");
  const [menuDisplayColor, setMenuDisplayColor] = useState<string | null>(
    "bg-yellow-200/80",
  );
  const [currentSelection, setCurrentSelection] = useState<Range | null>(null);
  const [checkedAnswers, setCheckedAnswers] = useState<Record<string, string>>(
    {},
  );
  const [wrongAnswerChoices, setWrongAnswerChoices] = useState<
    Record<string, string[]>
  >({});
  const [leftPaneWidth, setLeftPaneWidth] = useState(50);
  const [isResizing, setIsResizing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isQuestionLoading, setIsQuestionLoading] = useState(false);
  const [imageZoomLevels, setImageZoomLevels] = useState<
    Record<number, number>
  >({});
  const [showQuestionBank, setShowQuestionBank] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showCopyToast, setShowCopyToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [questionAttempts] = useState<any[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const passageRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);

  // Every finished module is recorded here so the results page can review all
  // questions (not just the last module).
  const recordsRef = useRef<ModuleRecord[]>([]);
  // Always points at the newest handleModuleComplete (fixes stale timer closure).
  const completeRef = useRef<() => void>(() => {});
  // Always holds the newest state, read by handleModuleComplete.
  const latest = useRef<any>({});
  latest.current = {
    answers: selectedAnswers,
    questions,
    marked: markedQuestions,
    module,
    section: selectedSection,
    difficulty: module2Difficulty,
  };

  const currentQuestion = questions[currentQuestionIndex];
  const isMath = selectedSection === "Math";
  const answerForCurrentQuestion =
    selectedAnswers[currentQuestionIndex] ?? selectedAnswer;
  const checkedAnswer = currentQuestion
    ? checkedAnswers[currentQuestion.question_id]
    : undefined;
  const isCurrentAnswerChecked =
    Boolean(answerForCurrentQuestion) &&
    checkedAnswer === answerForCurrentQuestion;
  const isCorrectAnswerLocked =
    isCurrentAnswerChecked &&
    currentQuestion != null &&
    isAnswerCorrect(currentQuestion, checkedAnswer);

  // Shared helpers for Math content
  const graphicsBlock =
    currentQuestion?.has_graphic &&
    currentQuestion.graphics?.length > 0 &&
    !currentQuestion.choice_graphics ? (
      <div className="my-4">
        {currentQuestion.graphics.map((graphic: any, idx: number) => {
          const zoom = imageZoomLevels[idx] ?? 100;
          const imagePath =
            typeof graphic === "string" ? graphic : graphic.image_path;
          return (
            <div key={idx} className="mb-6 flex items-start gap-3">
              {imagePath && (
                <div className="flex-1 min-w-0 overflow-auto">
                  <img
                    src={imagePath}
                    alt="Question graphic"
                    style={{ width: `${zoom}%` }}
                    className="h-auto rounded-lg border border-gray-200 transition-[width] duration-150"
                    onError={(e) =>
                      ((e.target as HTMLImageElement).style.display = "none")
                    }
                  />
                </div>
              )}
              <div className="flex flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => adjustImageZoom(idx, 20)}
                  disabled={zoom >= 200}
                  className="w-9 h-9 flex items-center justify-center border-2 border-gray-200 hover:bg-gray-50 rounded-full disabled:opacity-40 text-gray-600"
                >
                  <ZoomIn size={16} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => adjustImageZoom(idx, -20)}
                  disabled={zoom <= 50}
                  className="w-9 h-9 flex items-center justify-center border-2 border-gray-200 hover:bg-gray-50 rounded-full disabled:opacity-40 text-gray-600"
                >
                  <ZoomOut size={16} strokeWidth={2} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    ) : null;

  const tableBlock =
    currentQuestion?.table?.columns && !currentQuestion.has_graphic ? (
      <div className="my-4 overflow-x-auto">
        <table className="border border-gray-300 text-base">
          <thead>
            <tr>
              {currentQuestion.table.columns.map((c: string) => (
                <th
                  key={c}
                  className="border border-gray-300 px-4 py-2 bg-gray-50 font-semibold"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {currentQuestion.table.rows.map((row: string[], i: number) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td
                    key={j}
                    className="border border-gray-300 px-4 py-2 text-center"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : null;

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace(signInPath());
      } else {
        setUser(user);
        if (attemptId) {
          // A test we just finished is already in memory (even if storage failed).
          if (finishedAttempt?.id !== attemptId) {
            setViewedAttempt(
              loadAttempts(user.uid).find((a) => a.id === attemptId) ??
                "missing",
            );
          }
        } else if (testId) {
          loadModule1Questions();
        }
      }
    });
    return () => unsubscribe();
  }, [router, testId, attemptId]);

  useEffect(() => {
    if (timeRemaining > 0 && !showResults && !isTimeUp && !isTimerPaused) {
      timerRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsTimeUp(true);
            completeRef.current();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timeRemaining, showResults, isTimeUp, isTimerPaused, module]);

  useEffect(() => {
    const checkViewport = () => setIsMobile(window.innerWidth < 768);
    checkViewport();
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  useEffect(() => {
    if (!currentQuestion) return;
    setIsQuestionLoading(true);
    const timer = setTimeout(() => setIsQuestionLoading(false), 300);
    return () => clearTimeout(timer);
  }, [currentQuestion?.question_id]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("darkMode", isDarkMode.toString());
  }, [isDarkMode]);

  const loadModule1Questions = async () => {
    try {
      clearHighlights();
      setIsLoading(true);
      setLoadError(null);
      recordsRef.current = [];
      setShowResults(false);
      setFinishedAttempt(null);
      setViewedAttempt(null);
      setIsTimeUp(false);
      setModule2Difficulty(null);
      setSelectedSection("Reading and Writing");
      setCheckedAnswers({});
      setWrongAnswerChoices({});
      setCurrentSelection(null);
      setHighlightMenu({ visible: false, x: 0, y: 0 });
      const isAugustTest = testId === "august-sat";
      const response = await fetch(
        isAugustTest
          ? "/api/questions?test=Reading and Writing&source=august_2026"
          : "/api/questions?test=Reading and Writing&source=october_sat&module_level=standard",
      );
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) {
        setLoadError("No questions found for this test.");
      } else {
        setQuestions(data);
        setModule(1);
        setCurrentQuestionIndex(0);
        setSelectedAnswers({});
        setSelectedAnswer("");
        setEliminatedChoices(new Set());
        setMarkedQuestions(new Set());
        setTimeRemaining(
          (isAugustTest
            ? AUGUST_TEST_DURATION_MINUTES
            : SAT_TIMING.rw.module1) * 60,
        );
      }
      setIsTimerPaused(false);
      setIsLoading(false);
    } catch (error) {
      console.error("Error loading questions:", error);
      setLoadError("Failed to load questions. Please try again.");
      setIsLoading(false);
    }
  };

  // Saves the finished attempt and shows the results page.
  const finishTest = () => {
    const attempt: TestAttempt = {
      id: newAttemptId(),
      testId: testId ?? "october-sat",
      testName:
        PRACTICE_TESTS.find((test) => test.id === testId)?.name ??
        "October 2026 SAT",
      date: new Date().toISOString(),
      modules: recordsRef.current,
    };
    saveAttempt(attempt, auth?.currentUser?.uid);
    setFinishedAttempt(attempt);
    setShowResults(true);
    router.replace(`/practice-test?attempt=${attempt.id}`);
  };

  const loadModule2Questions = async (
    difficulty: "Easy" | "Hard" | "Medium",
    section: SectionName,
  ) => {
    try {
      clearHighlights();
      setIsLoading(true);
      setLoadError(null);
      const moduleLevel =
        difficulty === "Easy"
          ? "easy"
          : difficulty === "Hard"
            ? "hard"
            : "standard";
      const testParam = section;
      const response = await fetch(
        `/api/questions?test=${testParam}&source=october_sat&module_level=${moduleLevel}`,
      );
      const data = await response.json();
      const applyQuestions = (qs: DSATQuestion[]) => {
        setQuestions(qs);
        setCurrentQuestionIndex(0);
        setSelectedAnswers({});
        setSelectedAnswer("");
        setEliminatedChoices(new Set());
        setMarkedQuestions(new Set());
        setTimeRemaining(
          testParam === "Math"
            ? SAT_TIMING.math.module2 * 60
            : SAT_TIMING.rw.module2 * 60,
        );
        setIsTimeUp(false);
        setIsTimerPaused(false);
        setIsLoading(false);
      };
      if (!Array.isArray(data) || data.length === 0) {
        const fallbackResponse = await fetch(
          `/api/questions?test=${testParam}&source=october_sat&module_level=standard`,
        );
        const fallbackData = await fallbackResponse.json();
        if (Array.isArray(fallbackData) && fallbackData.length > 0) {
          applyQuestions(fallbackData);
          return;
        }
        setIsLoading(false);
        finishTest();
        return;
      }
      applyQuestions(data);
    } catch (error) {
      console.error("Error loading Module 2 questions:", error);
      setLoadError("Failed to load Module 2 questions. Please try again.");
      setIsLoading(false);
    }
  };

  const handleAnswerSelect = (answer: string) => {
    setSelectedAnswer(answer);
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQuestionIndex]: answer,
    }));
  };

  const copyCurrentQuestion = () => {
    if (!currentQuestion) return;
    const choices = Object.entries(currentQuestion.choices || {})
      .map(([key, value]) => `${key}. ${value}`)
      .join("\n");
    const text = [
      currentQuestion.passage,
      currentQuestion.question || currentQuestion.prompt,
      choices,
    ]
      .filter(Boolean)
      .join("\n\n");

    navigator.clipboard
      .writeText(text)
      .then(() => {
        setToastMessage("Copied to clipboard");
        setShowCopyToast(true);
        window.setTimeout(() => setShowCopyToast(false), 2000);
      })
      .catch((error) => {
        console.error("Clipboard write failed:", error);
      });
  };

  const handleAnswerHighlight = (key: string) => {
    if (isCorrectAnswerLocked) return;
    setHighlightedAnswer(key);
    handleAnswerSelect(key);
  };

  const toggleMarkForReview = () => {
    if (!currentQuestion) return;
    setMarkedQuestions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(currentQuestion.question_id)) {
        newSet.delete(currentQuestion.question_id);
      } else {
        newSet.add(currentQuestion.question_id);
      }
      return newSet;
    });
  };

  const toggleElimination = (e: React.MouseEvent, key: string) => {
    e.stopPropagation();
    setEliminatedChoices((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(key)) {
        newSet.delete(key);
      } else {
        newSet.add(key);
      }
      return newSet;
    });
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      clearHighlights();
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedAnswer("");
      setHighlightedAnswer("");
      setEliminatedChoices(new Set());
    } else {
      handleModuleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      clearHighlights();
      setCurrentQuestionIndex((prev) => prev - 1);
      setSelectedAnswer("");
      setHighlightedAnswer("");
      setEliminatedChoices(new Set());
    }
  };

  const handleModuleComplete = async () => {
    if (timerRef.current) clearInterval(timerRef.current);

    const {
      answers,
      questions: qs,
      marked,
      module: mod,
      section,
      difficulty,
    } = latest.current as {
      answers: Record<number, string>;
      questions: DSATQuestion[];
      marked: Set<string>;
      module: 1 | 2;
      section: SectionName;
      difficulty: "Easy" | "Hard" | "Medium" | null;
    };

    if (qs.length === 0) return;
    // Ignore double fires (timer + button).
    if (
      recordsRef.current.some((r) => r.section === section && r.module === mod)
    ) {
      return;
    }

    recordsRef.current = [
      ...recordsRef.current,
      {
        section,
        module: mod,
        difficulty: mod === 2 ? difficulty : null,
        questions: qs,
        answers,
        marked: [...marked],
      },
    ];

    if (testId === "august-sat") {
      finishTest();
      return;
    }

    if (mod === 1) {
      const responses = qs.map((q, index) => ({
        questionId: q.question_id,
        isCorrect: isAnswerCorrect(q, answers[index]),
        difficulty: q.difficulty,
      }));

      let nextDifficulty: "Easy" | "Hard" | "Medium" = "Medium";
      try {
        const routingResponse = await fetch("/api/adaptive-routing", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ responses, method: "EAP" }),
        });
        if (!routingResponse.ok) {
          throw new Error(`Routing API failed: ${routingResponse.status}`);
        }
        const routingData = await routingResponse.json();
        nextDifficulty = routingData.routing.module2Difficulty;
      } catch (error) {
        console.error("Error determining routing:", error);
      }

      setModule2Difficulty(nextDifficulty);
      setModule(2);
      // keep the live ref in sync so the next module's record carries it
      latest.current = {
        ...latest.current,
        module: 2,
        difficulty: nextDifficulty,
      };
      await loadModule2Questions(nextDifficulty, section);
    } else if (section === "Reading and Writing") {
      // RW done -> start Math module 1
      clearHighlights();
      setSelectedSection("Math");
      setModule(1);
      setModule2Difficulty(null);
      setCurrentQuestionIndex(0);
      setSelectedAnswers({});
      setSelectedAnswer("");
      setEliminatedChoices(new Set());
      setMarkedQuestions(new Set());
      setQuestions([]);
      setTimeRemaining(SAT_TIMING.math.module1 * 60);
      setIsTimeUp(false);
      setIsLoading(true);

      try {
        const response = await fetch(
          "/api/questions?test=Math&source=october_sat&module_level=standard",
        );
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          setQuestions(data);
          setIsLoading(false);
        } else {
          setIsLoading(false);
          finishTest();
        }
      } catch (error) {
        console.error("Error loading Math questions:", error);
        setIsLoading(false);
        setLoadError("Failed to load Math questions. Please try again.");
      }
    } else {
      // Math module 2 done -> results
      finishTest();
    }
  };
  completeRef.current = handleModuleComplete;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      });
    }
  };

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  const handleGoBack = () => {
    router.push("/practice-test");
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    const startX = e.clientX;
    const startWidth = leftPaneWidth;

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth =
        startWidth + ((e.clientX - startX) / window.innerWidth) * 100;
      setLeftPaneWidth(Math.max(30, Math.min(70, newWidth)));
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const highlightColors: Record<string, string> = {
    "bg-yellow-200/80": "rgb(253, 230, 138)",
    "bg-blue-200/80": "rgb(191, 219, 254)",
    "bg-pink-200/80": "rgb(251, 207, 232)",
  };

  const getHighlightColorClass = (span: HTMLElement) =>
    Object.entries(highlightColors).find(
      ([, rgb]) => rgb === span.style.backgroundColor,
    )?.[0] ?? null;

  const cleanupSelectionAndMenu = () => {
    window.getSelection()?.removeAllRanges();
    setCurrentSelection(null);
    setHighlightMenu({ visible: false, x: 0, y: 0 });
    setShowUnderlineSubmenu(false);
  };

  const handleTextSelection = () => {
    if (!isHighlightActive) {
      setHighlightMenu({ visible: false, x: 0, y: 0 });
      return;
    }

    const selection = window.getSelection();
    if (
      !selection ||
      selection.rangeCount === 0 ||
      selection.toString().trim().length === 0
    ) {
      setHighlightMenu({ visible: false, x: 0, y: 0 });
      return;
    }

    const range = selection.getRangeAt(0);
    const node = selection.anchorNode;
    const isInsidePassage =
      passageRef.current &&
      node &&
      (passageRef.current === node || passageRef.current.contains(node));
    const isInsideQuestion =
      questionRef.current &&
      node &&
      (questionRef.current === node || questionRef.current.contains(node));

    if (!isInsidePassage && !isInsideQuestion) {
      setHighlightMenu({ visible: false, x: 0, y: 0 });
      return;
    }

    const rect = range.getBoundingClientRect();
    setCurrentSelection(range);
    setMenuDisplayColor(activeHighlightColor);

    const menuWidth = 320;
    const menuHeight = 50;
    const edgePadding = 16;
    const minX = menuWidth / 2 + edgePadding;
    const maxX = window.innerWidth - menuWidth / 2 - edgePadding;
    const menuX = Math.max(minX, Math.min(rect.left + rect.width / 2, maxX));
    let menuY = rect.top - 10;
    if (menuY < menuHeight + edgePadding) {
      menuY = rect.bottom + 10 + menuHeight;
    }

    setHighlightMenu({ visible: true, x: menuX, y: menuY });
  };

  const wrapRangeMultiNode = (range: Range, span: HTMLElement) => {
    if (
      range.startContainer === range.endContainer &&
      range.startContainer.nodeType === Node.TEXT_NODE
    ) {
      range.surroundContents(span);
      return;
    }

    const walker = document.createTreeWalker(
      range.commonAncestorContainer,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) =>
          range.intersectsNode(node)
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_REJECT,
      },
    );
    const nodes: Text[] = [];
    let node: Node | null;
    while ((node = walker.nextNode())) nodes.push(node as Text);

    nodes.forEach((textNode) => {
      const nodeRange = document.createRange();
      nodeRange.selectNodeContents(textNode);
      if (textNode === range.startContainer) {
        nodeRange.setStart(textNode, range.startOffset);
      }
      if (textNode === range.endContainer) {
        nodeRange.setEnd(textNode, range.endOffset);
      }
      if (!nodeRange.collapsed) {
        nodeRange.surroundContents(span.cloneNode() as HTMLElement);
      }
    });
  };

  const applyUnderlineStyle = (
    style: "solid" | "dashed" | "dotted" | "none",
    overrideRange?: Range,
  ) => {
    const targetRange = overrideRange || currentSelection;
    if (!targetRange || targetRange.collapsed) {
      cleanupSelectionAndMenu();
      return;
    }

    const node = targetRange.commonAncestorContainer;
    const parentElement =
      node.nodeType === Node.TEXT_NODE
        ? node.parentElement
        : (node as HTMLElement);

    if (parentElement?.classList.contains("dsat-highlight")) {
      parentElement.classList.remove(
        "underline",
        "decoration-2",
        "decoration-gray-400",
        "decoration-solid",
        "decoration-dashed",
        "decoration-dotted",
      );
      if (style !== "none") {
        parentElement.classList.add(
          "underline",
          "decoration-2",
          "decoration-gray-400",
          `decoration-${style}`,
        );
      } else if (!parentElement.style.backgroundColor) {
        const parent = parentElement.parentNode;
        if (parent) {
          while (parentElement.firstChild) {
            parent.insertBefore(parentElement.firstChild, parentElement);
          }
          parent.removeChild(parentElement);
        }
      }
      cleanupSelectionAndMenu();
      return;
    }

    if (style === "none") {
      cleanupSelectionAndMenu();
      return;
    }

    const span = document.createElement("span");
    span.className = `dsat-highlight underline decoration-2 decoration-gray-400 decoration-${style}`;
    try {
      wrapRangeMultiNode(targetRange, span);
    } catch (error) {
      console.error("Underline error:", error);
    }
    cleanupSelectionAndMenu();
  };

  const applyHighlight = (colorClass: string, overrideRange?: Range) => {
    const targetRange = overrideRange || currentSelection;
    if (!targetRange || targetRange.collapsed) {
      cleanupSelectionAndMenu();
      return;
    }

    setActiveHighlightColor(colorClass);
    const backgroundColor =
      colorClass === "bg-yellow-200/80"
        ? "#fde68a"
        : colorClass === "bg-pink-200/80"
          ? "#fbcfe8"
          : "#bfdbfe";
    const node = targetRange.commonAncestorContainer;
    const parentElement =
      node.nodeType === Node.TEXT_NODE
        ? node.parentElement
        : (node as HTMLElement);

    if (parentElement?.classList.contains("dsat-highlight")) {
      const hadUnderline = parentElement.classList.contains("underline");
      const decorationStyle = [
        "decoration-solid",
        "decoration-dashed",
        "decoration-dotted",
      ].find((className) => parentElement.classList.contains(className));
      parentElement.style.backgroundColor = backgroundColor;
      parentElement.className = "dsat-highlight";
      if (hadUnderline) {
        parentElement.classList.add(
          "underline",
          "decoration-2",
          "decoration-gray-400",
        );
        if (decorationStyle) parentElement.classList.add(decorationStyle);
      }
      cleanupSelectionAndMenu();
      return;
    }

    const span = document.createElement("span");
    span.classList.add("dsat-highlight");
    span.style.backgroundColor = backgroundColor;
    span.style.padding = "2px 0";
    span.style.borderRadius = "2px";
    try {
      wrapRangeMultiNode(targetRange, span);
    } catch (error) {
      console.error("Highlight error:", error);
    }
    cleanupSelectionAndMenu();
  };

  const clearHighlights = () => {
    [passageRef.current, questionRef.current].forEach((container) => {
      container?.querySelectorAll(".dsat-highlight").forEach((highlight) => {
        const parent = highlight.parentNode;
        if (parent) {
          while (highlight.firstChild) {
            parent.insertBefore(highlight.firstChild, highlight);
          }
          parent.removeChild(highlight);
        }
      });
    });
  };

  const handleWordDoubleClick = (event: React.MouseEvent) => {
    if (!isHighlightActive || event.detail !== 2) return;
    setTimeout(() => {
      const selection = window.getSelection();
      if (
        selection &&
        !selection.isCollapsed &&
        selection.toString().trim().length > 0
      ) {
        const range = selection.getRangeAt(0);
        setCurrentSelection(range);
        applyHighlight(activeHighlightColor || "bg-yellow-200/80", range);
      }
    }, 10);
  };

  useEffect(() => {
    if (!highlightMenu.visible) setShowUnderlineSubmenu(false);
  }, [highlightMenu.visible]);

  useEffect(() => {
    if (!isHighlightActive) {
      clearHighlights();
      cleanupSelectionAndMenu();
    }
  }, [isHighlightActive]);

  useEffect(() => {
    const handleMouseUp = (event: MouseEvent) => {
      if (!isHighlightActive) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".dsat-highlight-toolbar")) return;

      const highlightSpan = target.closest(
        ".dsat-highlight",
      ) as HTMLElement | null;
      if (highlightSpan) {
        const range = document.createRange();
        range.selectNodeContents(highlightSpan);
        setCurrentSelection(range);
        setMenuDisplayColor(getHighlightColorClass(highlightSpan));

        const rect = highlightSpan.getBoundingClientRect();
        const menuWidth = 320;
        const menuHeight = 50;
        const edgePadding = 16;
        const minX = menuWidth / 2 + edgePadding;
        const maxX = window.innerWidth - menuWidth / 2 - edgePadding;
        const menuX = Math.max(
          minX,
          Math.min(rect.left + rect.width / 2, maxX),
        );
        let menuY = rect.top - 10;
        if (menuY < menuHeight + edgePadding) {
          menuY = rect.bottom + 10 + menuHeight;
        }
        setHighlightMenu({ visible: true, x: menuX, y: menuY });
        return;
      }

      setTimeout(handleTextSelection, 10);
    };

    document.addEventListener("mouseup", handleMouseUp);
    return () => document.removeEventListener("mouseup", handleMouseUp);
  }, [isHighlightActive, activeHighlightColor]);

  const checkCurrentAnswer = () => {
    if (!answerForCurrentQuestion || !currentQuestion) return;
    setCheckedAnswers((previous) => ({
      ...previous,
      [currentQuestion.question_id]: answerForCurrentQuestion,
    }));
    if (!isAnswerCorrect(currentQuestion, answerForCurrentQuestion)) {
      setWrongAnswerChoices((previous) => {
        const wrongChoices = previous[currentQuestion.question_id] ?? [];
        if (wrongChoices.includes(answerForCurrentQuestion)) return previous;
        return {
          ...previous,
          [currentQuestion.question_id]: [
            ...wrongChoices,
            answerForCurrentQuestion,
          ],
        };
      });
    }
  };

  const adjustImageZoom = (idx: number, delta: number) => {
    setImageZoomLevels((prev) => {
      const current = prev[idx] ?? 100;
      const next = Math.min(200, Math.max(50, current + delta));
      return { ...prev, [idx]: next };
    });
  };

  const memoizedPassage = useMemo(() => {
    if (!currentQuestion?.passage) return null;

    if (currentQuestion.notes && currentQuestion.notes.length > 0) {
      return (
        <>
          {currentQuestion.introduction && (
            <span
              className="text-[17px] sm:text-[19px] leading-[1.7] text-[#1C1C1E] dark:text-gray-100 font-serif"
              dangerouslySetInnerHTML={{ __html: currentQuestion.introduction }}
            />
          )}
          <span
            className={`text-[17px] sm:text-[19px] leading-[1.7] text-[#1C1C1E] dark:text-gray-100 font-serif ${currentQuestion.introduction ? "pl-12" : ""}`}
          >
            While researching a topic, a student has taken the following notes:{" "}
            {currentQuestion.notes.map((note: string, idx: number) => (
              <span key={idx}>
                {idx > 0 && "; "}
                {note}
              </span>
            ))}
          </span>
        </>
      );
    }

    let htmlContent = currentQuestion.passage;
    htmlContent = htmlContent.replace(/\[Graph:.*?\]/g, "");
    htmlContent = htmlContent.replace(/\[Table:.*?\]/g, "");

    if (currentQuestion.table && currentQuestion.table.title) {
      const tableTitle = currentQuestion.table.title;
      const parts = htmlContent.split(tableTitle);
      if (parts.length > 1) {
        const afterTable = parts[1];
        const lines = afterTable.split("\n");
        const paragraphLines = lines.filter((line) => {
          const trimmed = line.trim();
          return trimmed && !trimmed.includes("|");
        });
        htmlContent = paragraphLines.join(" ").trim();
      }
    }

    if (currentQuestion.has_underline && currentQuestion.underlined_text) {
      htmlContent = htmlContent.replace(
        currentQuestion.underlined_text,
        `<u class="bg-gray-200 dark:bg-gray-700 px-1">${currentQuestion.underlined_text}</u>`,
      );
    }

    const hasText1 = htmlContent.includes("Text 1");
    const hasText2 = htmlContent.includes("Text 2");

    if (hasText1 && hasText2) {
      const parts = htmlContent.split("Text 2");
      const text1Part = parts[0].replace("Text 1", "<strong>Text 1</strong> ");
      const text2Part = parts[1] ? ` <strong>Text 2</strong> ${parts[1]}` : "";
      htmlContent = text1Part + text2Part;
    }

    // Replace all line breaks with spaces for inline display
    htmlContent = htmlContent.replace(/\n+/g, " ");
    htmlContent = htmlContent.replace(/<br\s*\/?>/gi, " ");
    htmlContent = htmlContent.replace(/<\/p>\s*<p>/gi, " ");
    htmlContent = htmlContent.replace(/<\/?p>/gi, "");

    return (
      <>
        {currentQuestion.introduction && (
          <span
            className="text-[17px] sm:text-[19px] leading-[1.7] text-[#1C1C1E] dark:text-gray-100 font-serif"
            dangerouslySetInnerHTML={{ __html: currentQuestion.introduction }}
          />
        )}
        <span
          className={`text-[17px] sm:text-[19px] leading-[1.7] text-[#1C1C1E] dark:text-gray-100 font-serif ${currentQuestion.introduction ? "pl-12" : ""}`}
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />
      </>
    );
  }, [
    currentQuestion?.passage,
    currentQuestion?.introduction,
    currentQuestion?.has_underline,
    currentQuestion?.underlined_text,
    currentQuestion?.notes,
  ]);

  // A to D picks a choice; arrow keys move between questions.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowQuestionBank(false);
        setShowDirections(false);
        return;
      }
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const q = questions[currentQuestionIndex];
      if (!q) return;
      const key = e.key.toUpperCase();
      if (["A", "B", "C", "D"].includes(key) && q.choices?.[key]) {
        e.preventDefault();
        handleAnswerHighlight(key);
      } else if (e.key === "ArrowRight" && currentQuestionIndex < questions.length - 1) {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowLeft" && currentQuestionIndex > 0) {
        e.preventDefault();
        handlePrevious();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // A new module starts with the navigator closed.
  useEffect(() => {
    setShowQuestionBank(false);
  }, [module, isMath]);

  const exitToSelection = () => {
    router.push("/practice-test");
  };

  if (showSelection) {
    return <PracticeTestSelection />;
  }

  // Results: a saved attempt (?attempt=<id>) or the one we just finished.
  if (attemptId) {
    const attempt =
      finishedAttempt?.id === attemptId ? finishedAttempt : viewedAttempt;
    if (attempt === "missing") {
      return (
        <StateScreen
          title="We couldn't find that attempt."
          action="Back to practice tests"
          onAction={exitToSelection}
        />
      );
    }
    if (!attempt) return <SkeletonLoader />;
    return <TestResults attempt={attempt} onExitAction={exitToSelection} />;
  }

  if (isLoading) {
    return <SkeletonLoader />;
  }

  if (loadError || !currentQuestion) {
    if (!loadError) return <SkeletonLoader />;
    return (
      <StateScreen
        title={loadError}
        action="Back to practice tests"
        onAction={() => {
          setLoadError(null);
          router.push("/practice-test");
        }}
      />
    );
  }

  const sectionHue = HUES[isMath ? "blue" : "green"];
  const answeredCount = questions.filter((_, i) => selectedAnswers[i]).length;
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const lowTime = timeRemaining <= 300;
  const isMarked = markedQuestions.has(currentQuestion?.question_id ?? "");
  const canCheck =
    Boolean(answerForCurrentQuestion) && !isCurrentAnswerChecked;

  const goToQuestion = (index: number) => {
    clearHighlights();
    setCurrentQuestionIndex(index);
    setSelectedAnswer("");
    setHighlightedAnswer("");
    setEliminatedChoices(new Set());
    setShowQuestionBank(false);
  };

  // One choice row, styled like a Question Rush session.
  const renderChoice = (key: string, value: string) => {
    const isSelected = answerForCurrentQuestion === key;
    const isEliminated = eliminatedChoices.has(key);
    const isPreviouslyWrong =
      wrongAnswerChoices[currentQuestion.question_id]?.includes(key) ?? false;
    const isCorrectOption =
      isCorrectAnswerLocked && key === currentQuestion.correct_answer;
    const tone = isCorrectOption
      ? { ring: HUES.green.c, bg: HUES.green.t, badge: HUES.green.c }
      : isPreviouslyWrong
        ? { ring: HUES.orange.c, bg: HUES.orange.t, badge: HUES.orange.c }
        : isSelected
          ? { ring: HUES.blue.c, bg: "#fff", badge: HUES.blue.c }
          : null;
    return (
      <div key={key} className="flex items-center gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={isSelected}
          aria-keyshortcuts={key}
          disabled={isCorrectAnswerLocked}
          onClick={() => handleAnswerHighlight(key)}
          className="mp-press flex min-w-0 flex-1 items-center gap-3.5 rounded-[18px] px-4 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] disabled:cursor-default"
          style={{
            background: tone?.bg ?? "#fff",
            boxShadow: `0 0 0 ${tone ? 2 : 1}px ${tone?.ring ?? "rgba(18,18,18,0.14)"}`,
            opacity: isEliminated ? 0.5 : 1,
          }}
        >
          <span
            aria-hidden="true"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[13px] font-bold"
            style={
              tone
                ? { background: tone.badge, color: "#fff" }
                : { boxShadow: "inset 0 0 0 1.5px rgba(18,18,18,0.35)", color: "var(--mp-ink)" }
            }
          >
            {isCorrectOption ? (
              <Check className="h-4 w-4" strokeWidth={3} />
            ) : isPreviouslyWrong ? (
              <X className="h-4 w-4" strokeWidth={3} />
            ) : (
              key
            )}
          </span>
          {currentQuestion.choice_graphics?.[key] ? (
            <img
              src={currentQuestion.choice_graphics[key]}
              alt={`Choice ${key}`}
              className="h-auto max-w-full"
            />
          ) : (
            <span
              className={`min-w-0 flex-1 font-serif text-[16.5px] leading-snug text-[#1c1c1e] sm:text-[18px] ${isEliminated ? "line-through" : ""}`}
            >
              {value}
            </span>
          )}
        </button>
        {isCrossOutMode && (
          <button
            type="button"
            onClick={(e) => toggleElimination(e, key)}
            aria-label={isEliminated ? `Restore choice ${key}` : `Cross out choice ${key}`}
            aria-pressed={isEliminated}
            className="mp-press grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--mp-muted)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] [@media(hover:hover)]:hover:bg-white"
          >
            <span className="relative grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold shadow-[inset_0_0_0_1.5px_currentColor]">
              {key}
              <span className="absolute h-[1.5px] w-full -rotate-45 bg-current" />
            </span>
          </button>
        )}
      </div>
    );
  };

  const choiceList =
    currentQuestion?.choices && Object.keys(currentQuestion.choices).length > 0 ? (
      <div role="radiogroup" aria-label="Answer choices" className="space-y-2.5">
        {Object.entries(currentQuestion.choices).map(([key, value]) =>
          renderChoice(key, value as string),
        )}
      </div>
    ) : currentQuestion ? (
      <div className="mp-card !p-5">
        <label htmlFor="spr-answer" className="text-[14px] font-semibold">
          Your answer
        </label>
        <p className="mt-0.5 text-[12.5px] text-[var(--mp-muted)]">
          Type a number, fraction (3/4) or decimal.
        </p>
        <input
          id="spr-answer"
          value={selectedAnswers[currentQuestionIndex] ?? ""}
          onChange={(e) => handleAnswerSelect(e.target.value)}
          inputMode="decimal"
          autoComplete="off"
          placeholder="e.g. 12 or 3/4"
          className="mp-input mt-3 w-full font-mono !text-[17px]"
        />
      </div>
    ) : null;

  const toolButton = (
    on: boolean,
    label: string,
    onClick: () => void,
    icon: React.ReactNode,
    extra = "",
  ) => (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`mp-press inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] ${extra}`}
      style={
        on
          ? { background: "var(--mp-ink)", color: "#fff" }
          : { background: "var(--mp-panel)", color: "var(--mp-ink-2)" }
      }
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );

  return (
    <>
      {currentQuestion && (
        <main className="mp relative flex min-h-dvh flex-col bg-[#fbfbfc] font-sans text-[var(--mp-ink)] antialiased selection:bg-[#ffe066]/70 md:h-dvh md:overflow-hidden">
          {highlightMenu.visible && (
            <div
              className="dsat-highlight-toolbar fixed z-[100] flex max-w-[90vw] items-center gap-2 rounded-full bg-white px-3 py-2 shadow-[0_0_0_1px_var(--mp-line),0_12px_32px_-12px_rgba(18,18,18,0.3)]"
              style={{
                top: highlightMenu.y,
                left: highlightMenu.x,
                transform: "translate(-50%, -100%)",
              }}
            >
              {[
                ["bg-yellow-200/80", "#fde68a", "Yellow"],
                ["bg-blue-200/80", "#bfdbfe", "Blue"],
                ["bg-pink-200/80", "#fbcfe8", "Pink"],
              ].map(([cls, hex, name]) => (
                <button
                  key={cls}
                  type="button"
                  aria-label={`Highlight ${name.toLowerCase()}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyHighlight(cls)}
                  className="h-7 w-7 rounded-full transition-transform active:scale-90"
                  style={{
                    background: hex,
                    boxShadow:
                      menuDisplayColor === cls
                        ? "0 0 0 2px #fff, 0 0 0 4px var(--mp-ink)"
                        : "inset 0 0 0 1px rgba(0,0,0,0.06)",
                  }}
                />
              ))}
              <span className="mx-1 h-6 w-px bg-[var(--mp-line)]" />
              <div className="relative">
                <button
                  type="button"
                  aria-label="Underline"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowUnderlineSubmenu((v) => !v);
                  }}
                  className="grid h-8 w-8 place-items-center rounded-full text-[var(--mp-muted)] hover:bg-[var(--mp-panel)]"
                >
                  <UnderlineIcon size={17} />
                </button>
                {showUnderlineSubmenu && (
                  <div
                    onMouseDown={(e) => e.stopPropagation()}
                    className="absolute left-1/2 top-10 z-50 flex w-20 -translate-x-1/2 flex-col items-center rounded-2xl bg-white py-1 shadow-[0_0_0_1px_var(--mp-line),0_12px_32px_-12px_rgba(18,18,18,0.3)]"
                  >
                    {(["solid", "dashed", "dotted"] as const).map((style) => (
                      <button
                        key={style}
                        type="button"
                        aria-label={`Underline ${style}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => applyUnderlineStyle(style)}
                        className="flex w-full items-center justify-center rounded-lg py-2.5 hover:bg-[var(--mp-panel)]"
                      >
                        <span
                          className="border-b-2 border-[var(--mp-ink-2)] px-1 font-serif text-base leading-none"
                          style={{ borderBottomStyle: style }}
                        >
                          U
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyUnderlineStyle("none")}
                      className="w-full rounded-lg py-2 text-xs text-[var(--mp-muted)] hover:bg-[var(--mp-panel)]"
                    >
                      None
                    </button>
                  </div>
                )}
              </div>
              <button
                type="button"
                aria-label="Copy selection"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const text = currentSelection?.toString() || "";
                  navigator.clipboard.writeText(text).catch(() => {});
                  setHighlightMenu({ visible: false, x: 0, y: 0 });
                }}
                className="grid h-8 w-8 place-items-center rounded-full text-[var(--mp-muted)] hover:bg-[var(--mp-panel)]"
              >
                <Copy size={17} />
              </button>
              <button
                type="button"
                aria-label="Clear highlights"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  clearHighlights();
                  cleanupSelectionAndMenu();
                }}
                className="grid h-8 w-8 place-items-center rounded-full text-[var(--mp-muted)] hover:bg-[var(--mp-panel)]"
              >
                <Trash2 size={17} />
              </button>
            </div>
          )}

          <style>{`
            .dsat-highlight { cursor: pointer; transition: opacity 0.15s ease; }
            .dsat-highlight:hover { opacity: 0.6; }
          `}</style>

          {/* Top bar, as in a Question Rush session. */}
          <header className="relative z-40 shrink-0 border-b border-[var(--mp-line)] bg-white/85 px-4 backdrop-blur-xl sm:px-6">
            <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={handleGoBack}
                aria-label="Leave the test"
                className="mp-press grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--mp-panel)] text-[var(--mp-muted)] outline-none hover:text-[var(--mp-ink)] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="relative min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setShowDirections(!showDirections)}
                  aria-expanded={showDirections}
                  className="directions-btn flex min-w-0 max-w-full items-center gap-1 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
                >
                  <span className="truncate text-[15px] font-semibold tracking-[-0.015em]">
                    <span className="hidden sm:inline">{isMath ? "Math" : "Reading and Writing"}, module {module}</span>
                    <span className="sm:hidden">Module {module}</span>
                  </span>
                  <span className="shrink-0 text-[15px] font-medium text-[var(--mp-muted)]">
                    &nbsp;{currentQuestionIndex + 1} of {questions.length}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--mp-muted)] transition-transform ${showDirections ? "rotate-180" : ""}`}
                  />
                </button>
                {showDirections && (
                  <div className="directions-menu absolute left-0 top-11 z-50 w-[min(90vw,520px)] rounded-[22px] bg-white p-5 text-[14.5px] leading-relaxed text-[var(--mp-ink-2)] shadow-[0_0_0_1px_var(--mp-line),0_24px_48px_-24px_rgba(18,18,18,0.35)]">
                    <p className="mb-1.5 text-[15px] font-semibold text-[var(--mp-ink)]">Directions</p>
                    {isMath
                      ? "The questions in this section address a number of important math skills. Use of a calculator is permitted for all questions. Unless otherwise indicated, all variables and expressions represent real numbers, and figures are drawn to scale."
                      : "The questions in this section address a number of important reading and writing skills. Each question includes one or more passages, which may include a table or graph. Read each passage and question carefully, and then choose the best answer to the question based on the passage(s). All questions in this section are multiple-choice with four answer choices. Each question has a single best answer."}
                  </div>
                )}
              </div>

              <div
                className="mp-chip shrink-0 tabular-nums"
                style={{
                  background: lowTime ? HUES.orange.t : "var(--mp-panel)",
                  color: lowTime ? HUES.orange.d : "var(--mp-ink-2)",
                }}
                role="timer"
                aria-label={`${Math.ceil(timeRemaining / 60)} minutes left`}
              >
                <Clock className="h-3.5 w-3.5" />
                {isTimerHidden ? "Hidden" : formatTime(timeRemaining)}
              </div>
              <button
                type="button"
                onClick={() => setIsTimerPaused(!isTimerPaused)}
                aria-label={isTimerPaused ? "Resume the timer" : "Pause the timer"}
                className="mp-press hidden h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--mp-muted)] outline-none hover:bg-[var(--mp-panel)] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] sm:grid"
              >
                {isTimerPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIsTimerHidden(!isTimerHidden)}
                className="mp-press hidden h-9 shrink-0 rounded-full px-3 text-[13px] font-semibold text-[var(--mp-muted)] outline-none hover:bg-[var(--mp-panel)] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] md:block"
              >
                {isTimerHidden ? "Show time" : "Hide time"}
              </button>

              <span className="mx-1 hidden h-6 w-px bg-[var(--mp-line)] md:block" />
              {!isMath &&
                toolButton(
                  isHighlightActive,
                  "Highlight",
                  () => setIsHighlightActive(!isHighlightActive),
                  <Highlighter className="h-4 w-4" />,
                  "hidden md:inline-flex",
                )}
              {isMath &&
                toolButton(
                  showCalculator,
                  "Calculator",
                  () => setShowCalculator(!showCalculator),
                  <CalculatorIcon className="h-4 w-4" />,
                  "hidden md:inline-flex",
                )}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  aria-label="More"
                  aria-expanded={showMoreMenu}
                  className="more-btn mp-press grid h-9 w-9 place-items-center rounded-full text-[var(--mp-muted)] outline-none hover:bg-[var(--mp-panel)] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </button>
                {showMoreMenu && (
                  <div className="more-menu absolute right-0 top-11 z-50 w-64 rounded-[20px] bg-white p-1.5 shadow-[0_0_0_1px_var(--mp-line),0_24px_48px_-24px_rgba(18,18,18,0.35)]">
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      className="flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-[14.5px] hover:bg-[var(--mp-panel)]"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-4 w-4 text-[var(--mp-muted)]" />
                      ) : (
                        <Maximize2 className="h-4 w-4 text-[var(--mp-muted)]" />
                      )}
                      {isFullscreen ? "Exit full screen" : "Full screen"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        copyCurrentQuestion();
                        setShowMoreMenu(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-[14.5px] hover:bg-[var(--mp-panel)]"
                    >
                      <Copy className="h-4 w-4 text-[var(--mp-muted)]" />
                      Copy question
                    </button>
                    <div className="mt-1 border-t border-[var(--mp-line)] px-3 pb-1.5 pt-2.5 text-[12.5px] leading-relaxed text-[var(--mp-muted)]">
                      Question {currentQuestion.question_id}
                      <br />A to D to choose, arrow keys to move.
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* One segment per question: answered, marked, current. */}
            <ol className="mx-auto flex max-w-[1400px] gap-1 pb-3" aria-label="Questions">
              {questions.map((q, i) => {
                const isCurrent = i === currentQuestionIndex;
                const answered = Boolean(selectedAnswers[i]);
                const marked = markedQuestions.has(q.question_id);
                return (
                  <li key={q.question_id ?? i} className="relative flex-1">
                    <button
                      type="button"
                      onClick={() => goToQuestion(i)}
                      aria-label={`Question ${i + 1}${answered ? ", answered" : ""}${marked ? ", marked for review" : ""}`}
                      aria-current={isCurrent ? "step" : undefined}
                      className="group block w-full py-1.5 outline-none"
                    >
                      <span
                        className={`block h-1.5 rounded-full transition-[background-color,transform] duration-200 group-focus-visible:ring-2 group-focus-visible:ring-[var(--mp-blue)] ${isCurrent ? "scale-y-[1.6]" : ""}`}
                        style={{
                          background: isCurrent
                            ? "var(--mp-ink)"
                            : marked
                              ? HUES.yellow.c
                              : answered
                                ? sectionHue.c
                                : "rgba(18,18,18,0.1)",
                        }}
                      />
                    </button>
                  </li>
                );
              })}
            </ol>
          </header>

          {/* Question meta and tools. */}
          <div className="mx-auto flex w-full max-w-[1400px] shrink-0 flex-wrap items-center gap-2 px-4 pt-5 sm:px-6">
            <span className="mp-chip" style={{ background: sectionHue.t, color: sectionHue.d }}>
              <span className="h-2 w-2 rounded-full" style={{ background: sectionHue.c }} />
              Question {currentQuestionIndex + 1}
            </span>
            {currentQuestion.skill && (
              <span className="hidden text-[13px] text-[var(--mp-muted)] sm:inline">
                {currentQuestion.skill}
              </span>
            )}
            <span className="ml-auto flex items-center gap-1.5">
              {toolButton(
                isMarked,
                isMarked ? "Marked" : "Mark for review",
                toggleMarkForReview,
                <Bookmark className={`h-4 w-4 ${isMarked ? "fill-current" : ""}`} />,
              )}
              {toolButton(
                isCrossOutMode,
                "Cross out",
                () => setIsCrossOutMode(!isCrossOutMode),
                <span className="relative grid h-4 w-4 place-items-center text-[11px] font-bold">
                  S
                  <span className="absolute h-[1.5px] w-4 -rotate-45 bg-current" />
                </span>,
              )}
            </span>
          </div>

          <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-4 pb-28 pt-4 sm:px-6 md:min-h-0 md:pb-4">
            {isMath ? (
              <div
                className={`grid min-h-0 flex-1 gap-4 ${showCalculator ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}
              >
                <div className={`min-h-0 md:overflow-y-auto ${showCalculator ? "" : "mx-auto w-full max-w-[760px]"}`}>
                  {isQuestionLoading ? (
                    <QuestionSkeletonBlock />
                  ) : (
                    <>
                      <section
                        aria-label="Question"
                        className="mp-card !bg-white !p-6 shadow-[0_0_0_1px_var(--mp-line)] md:!p-8"
                        ref={questionRef}
                      >
                        <div className="font-serif text-[17px] leading-[1.7] text-[#1c1c1e] sm:text-[18.5px]">
                          {currentQuestion.question}
                        </div>
                        {graphicsBlock}
                        {tableBlock}
                      </section>
                      <div className="mt-4">{choiceList}</div>
                    </>
                  )}
                </div>
                <AnimatePresence>
                  {showCalculator && (
                    <motion.aside
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                      className="hidden min-h-[520px] flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_0_0_1px_var(--mp-line)] md:flex"
                    >
                      <div className="flex shrink-0 items-center justify-between border-b border-[var(--mp-line)] px-4 py-2.5">
                        <p className="text-[14px] font-semibold">Desmos calculator</p>
                        <button
                          type="button"
                          onClick={() => setShowCalculator(false)}
                          aria-label="Close the calculator"
                          className="grid h-8 w-8 place-items-center rounded-full text-[var(--mp-muted)] hover:bg-[var(--mp-panel)]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="min-h-0 flex-1">
                        <DesmosCalculator />
                      </div>
                    </motion.aside>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
                <section
                  aria-label="Passage"
                  className={`passage-content mp-card !bg-white !p-6 shadow-[0_0_0_1px_var(--mp-line)] md:!p-8 lg:max-h-full lg:self-start lg:overflow-y-auto ${isHighlightActive ? "cursor-text" : ""}`}
                  onMouseUp={handleTextSelection}
                  onClick={handleWordDoubleClick}
                >
                  {isQuestionLoading ? (
                    <PassageSkeletonBlock />
                  ) : (
                    <div
                      ref={passageRef}
                      className="font-serif text-[17px] leading-[1.7] text-[#1c1c1e] sm:text-[18.5px]"
                    >
                      {memoizedPassage && <div>{memoizedPassage}</div>}
                      {currentQuestion.has_graphic &&
                        currentQuestion.graphics?.length > 0 &&
                        currentQuestion.graphics.map((graphic: any, idx: number) => {
                          const zoom = imageZoomLevels[idx] ?? 100;
                          const imagePath =
                            typeof graphic === "string" ? graphic : graphic.image_path;
                          return imagePath ? (
                            <div key={idx} className="mt-6 flex items-start gap-3">
                              <div className="min-w-0 flex-1 overflow-auto">
                                <img
                                  src={imagePath}
                                  alt="Question graphic"
                                  style={{ width: `${zoom}%` }}
                                  className="h-auto rounded-[12px] transition-[width] duration-150"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).style.display = "none";
                                  }}
                                />
                              </div>
                              <div className="flex shrink-0 flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => adjustImageZoom(idx, 20)}
                                  disabled={zoom >= 200}
                                  aria-label="Zoom in"
                                  className="grid h-9 w-9 place-items-center rounded-full bg-[var(--mp-panel)] text-[var(--mp-ink-2)] disabled:opacity-40"
                                >
                                  <ZoomIn className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => adjustImageZoom(idx, -20)}
                                  disabled={zoom <= 50}
                                  aria-label="Zoom out"
                                  className="grid h-9 w-9 place-items-center rounded-full bg-[var(--mp-panel)] text-[var(--mp-ink-2)] disabled:opacity-40"
                                >
                                  <ZoomOut className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          ) : null;
                        })}
                    </div>
                  )}
                </section>

                <section
                  aria-label="Answer"
                  ref={questionRef}
                  className={`flex min-h-0 flex-col lg:overflow-y-auto lg:px-1 lg:pb-2 ${isHighlightActive ? "cursor-text" : ""}`}
                  onMouseUp={handleTextSelection}
                  onClick={handleWordDoubleClick}
                >
                  {isQuestionLoading ? (
                    <QuestionSkeletonBlock />
                  ) : (
                    <>
                      {(currentQuestion.prompt || currentQuestion.question) && (
                        <p className="mb-5 font-serif text-[17px] leading-relaxed text-[#1c1c1e] sm:text-[18.5px]">
                          {currentQuestion.prompt || currentQuestion.question}
                        </p>
                      )}
                      {choiceList}
                    </>
                  )}
                </section>
              </div>
            )}
          </div>

          {/* Action bar. */}
          <footer
            className="fixed inset-x-0 bottom-0 z-30 shrink-0 border-t border-[var(--mp-line)] bg-white/90 backdrop-blur-xl md:static"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="relative mx-auto flex h-[68px] max-w-[1400px] items-center gap-2 px-4 sm:gap-3 sm:px-6">
              <button
                type="button"
                onClick={() => setShowQuestionBank(!showQuestionBank)}
                aria-expanded={showQuestionBank}
                className="question-bank-btn mp-btn mp-btn--soft mp-btn--sm mp-press tabular-nums"
              >
                {answeredCount} of {questions.length} answered
                <ChevronDown className={`h-4 w-4 transition-transform ${showQuestionBank ? "rotate-180" : ""}`} />
              </button>
              <p className="hidden flex-1 text-[12.5px] text-[var(--mp-muted)] lg:block">
                A to D to choose, arrow keys to move.
              </p>
              <div className="flex-1 lg:hidden" />
              {canCheck && (
                <button
                  type="button"
                  onClick={checkCurrentAnswer}
                  className="mp-btn mp-btn--soft mp-press hidden sm:inline-flex"
                >
                  Check
                </button>
              )}
              <button
                type="button"
                onClick={handlePrevious}
                disabled={currentQuestionIndex === 0}
                aria-label="Previous question"
                className="mp-press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--mp-panel)] text-[var(--mp-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="mp-btn mp-btn--ink mp-press min-w-[132px] sm:min-w-[150px]"
              >
                {isLastQuestion ? "Submit module" : "Next"}
                {!isLastQuestion && <ArrowRight className="h-4 w-4" />}
              </button>

              {showQuestionBank && (
                <div className="absolute bottom-[76px] left-4 z-50 max-h-[60vh] w-[min(calc(100vw-2rem),420px)] overflow-y-auto rounded-[22px] bg-white p-5 shadow-[0_0_0_1px_var(--mp-line),0_24px_48px_-24px_rgba(18,18,18,0.35)] sm:left-6">
                  <div className="flex items-baseline justify-between">
                    <p className="text-[15px] font-semibold">
                      {isMath ? "Math" : "Reading and Writing"}, module {module}
                    </p>
                    <p className="text-[13px] tabular-nums text-[var(--mp-muted)]">
                      {answeredCount} of {questions.length} answered
                    </p>
                  </div>
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-[var(--mp-muted)]">
                    <li className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ background: sectionHue.c }} />
                      Answered
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ background: HUES.yellow.c }} />
                      Marked
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[var(--mp-ink)]" />
                      Current
                    </li>
                  </ul>
                  <div className="mt-4 grid grid-cols-6 gap-2 sm:grid-cols-8">
                    {questions.map((q, index) => {
                      const marked = markedQuestions.has(q.question_id);
                      const answered = Boolean(selectedAnswers[index]);
                      const current = index === currentQuestionIndex;
                      return (
                        <button
                          key={q.question_id ?? index}
                          type="button"
                          onClick={() => goToQuestion(index)}
                          aria-label={`Question ${index + 1}${answered ? ", answered" : ""}${marked ? ", marked" : ""}`}
                          className="mp-press relative grid h-10 place-items-center rounded-full text-[13px] font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
                          style={
                            current
                              ? { background: "var(--mp-ink)", color: "#fff" }
                              : answered
                                ? { background: sectionHue.t, color: sectionHue.d }
                                : { background: "var(--mp-panel)", color: "var(--mp-ink-2)" }
                          }
                        >
                          {index + 1}
                          {marked && (
                            <span
                              aria-hidden="true"
                              className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full ring-2 ring-white"
                              style={{ background: HUES.yellow.c }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </footer>

          <AnimatePresence>
            {showCopyToast && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                className="fixed bottom-24 left-1/2 z-[200] -translate-x-1/2 rounded-full bg-[var(--mp-ink)] px-4 py-2 text-sm font-medium text-white"
              >
                {toastMessage}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      )}
    </>
  );
}
