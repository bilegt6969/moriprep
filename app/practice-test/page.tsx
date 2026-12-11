"use client";

import DesmosCalculator from "@/components/dsat/DesmosCalculator";
import PreviousAttempts from "@/components/dsat/PreviousAttempts";
import TestResults from "@/components/dsat/TestResults";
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
  AlertCircle,
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  Clock,
  Command,
  Copy,
  Check,
  Highlighter,
  History,
  Info,
  Maximize2,
  Minimize2,
  Moon,
  MoreVertical,
  Pause,
  Play,
  Trash2,
  Underline as UnderlineIcon,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { HUES, MpPage, MpSection, Rise, SECTION_HUE } from "components/mp/kit";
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

function SkeletonFooter() {
  return (
    <footer className="flex items-center justify-between px-6 py-3 border-t border-gray-200 dark:border-gray-700 shrink-0 bg-white dark:bg-gray-900">
      <div className="flex items-center gap-4">
        <div className="w-24 h-10 bg-gray-100 dark:bg-gray-800 rounded-full animate-pulse" />
        <div className="w-10 h-10 bg-gray-100 dark:bg-gray-800 rounded-full animate-pulse" />
      </div>
      <div className="flex items-center gap-3">
        <div className="w-24 h-9 bg-gray-100 dark:bg-gray-800 rounded-full animate-pulse" />
        <div className="w-20 h-9 bg-gray-100 dark:bg-gray-800 rounded-full animate-pulse" />
        <div className="w-20 h-9 bg-gray-100 dark:bg-gray-800 rounded-full animate-pulse" />
      </div>
    </footer>
  );
}

function SkeletonHeader() {
  return (
    <header className="flex items-center justify-between px-6 py-2.5 border-b border-gray-200 dark:border-gray-700 shrink-0 bg-white dark:bg-gray-900 z-40 relative sticky top-0">
      <div className="flex items-center gap-6 w-1/3">
        <div className="w-20 h-5 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        <div className="w-24 h-5 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      </div>

      <div className="flex flex-col items-center justify-center w-1/3">
        <div className="w-16 h-7 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-1.5" />
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse" />
          <div className="w-14 h-6 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse" />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 w-1/3">
        <div className="w-16 h-10 bg-gray-200 dark:bg-gray-700 rounded-2xl animate-pulse" />
        <div className="w-12 h-10 bg-gray-200 dark:bg-gray-700 rounded-2xl animate-pulse" />
        <div className="w-16 h-8 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse ml-2" />
      </div>
    </header>
  );
}

function SkeletonLoader() {
  return (
    <div className="flex flex-col h-dvh max-w-[1920px] mx-auto bg-white dark:bg-gray-900 font-sans text-gray-900 dark:text-gray-100 overflow-auto md:overflow-hidden">
      <SkeletonHeader />
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <div className="w-full md:w-1/2 overflow-hidden bg-white dark:bg-gray-900 md:border-r md:border-gray-200 dark:border-gray-700">
          <div className="p-6 sm:p-8 md:p-10">
            <PassageSkeletonBlock />
          </div>
        </div>
        <div className="w-full md:w-1/2 overflow-hidden flex flex-col">
          <div className="px-6 md:px-8 py-3 bg-white dark:bg-gray-900 sticky top-0 z-10 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between gap-2 bg-gray-100 dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 rounded-full px-2 py-1.5">
              <div className="flex items-center gap-1 sm:gap-2">
                <div className="w-8 h-8 bg-gray-300/70 rounded-lg animate-pulse shrink-0" />
                <div className="w-32 h-9 bg-gray-300/70 rounded-full animate-pulse hidden sm:block" />
              </div>
            </div>
          </div>
          <div className="p-5 sm:p-6 md:p-8 pt-5 sm:pt-6 pb-6">
            <QuestionSkeletonBlock />
          </div>
        </div>
      </div>
      <SkeletonFooter />
    </div>
  );
}

/**
 * A practice test, drawn as what the student will sit: each timed module is a
 * block sized by its minutes, grouped by section.
 */
function PracticeTestCard({
  test,
  onStart,
}: {
  test: PracticeTestItem;
  onStart: () => void;
}) {
  const parts = test.parts ?? [];
  const totalMinutes = parts.reduce((sum, part) => sum + part.minutes, 0);
  const sections = parts.reduce<{ section: SectionKey; parts: TestPart[] }[]>(
    (groups, part) => {
      const last = groups[groups.length - 1];
      if (last?.section === part.section) last.parts.push(part);
      else groups.push({ section: part.section, parts: [part] });
      return groups;
    },
    [],
  );
  const titleId = `${test.id}-title`;

  return (
    <Rise as="article" className="mp-card flex flex-col">
      <h3
        id={titleId}
        className="text-[22px] font-semibold leading-[1.15] tracking-[-0.03em] md:text-[24px]"
      >
        {test.name}
      </h3>
      <p className="mt-2 max-w-[44ch] text-pretty text-[15px] leading-[1.45] text-[var(--mp-muted)]">
        {test.description}
      </p>

      <div className="mt-8 flex gap-3">
        {sections.map((group, index) => {
          const hue = HUES[SECTION_HUE[group.section]];
          const minutes = group.parts.reduce((sum, part) => sum + part.minutes, 0);
          return (
            <div
              key={`${group.section}-${index}`}
              className="min-w-0"
              style={{ flexGrow: minutes, flexBasis: 0 }}
            >
              <div className="flex gap-1" aria-hidden="true">
                {group.parts.map((part, partIndex) => (
                  <span
                    key={partIndex}
                    className="flex h-9 min-w-0 items-center rounded-[10px] px-2.5 text-[12.5px] font-semibold tabular-nums text-[var(--mp-ink-2)]"
                    style={{
                      flexGrow: part.minutes,
                      flexBasis: 0,
                      background: hue.t,
                      boxShadow: `inset 0 0 0 1px ${hue.c}33`,
                    }}
                  >
                    <span className="truncate">{formatDuration(part.minutes)}</span>
                  </span>
                ))}
              </div>
              <p className="mt-3 truncate text-[14px] font-semibold tracking-[-0.01em]">
                {SECTION_LABEL[group.section]}
              </p>
              <p className="mt-0.5 text-[13px] text-[var(--mp-muted)]">
                {group.parts.length > 1
                  ? `${group.parts.length} modules`
                  : "One sitting"}
                <span className="sr-only">, {formatDuration(minutes)}</span>
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-auto flex flex-col gap-4 pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[15px] tabular-nums tracking-[-0.012em]">
          <span className="font-semibold">{test.questions} questions</span>
          <span className="text-[var(--mp-muted)]"> in {formatDuration(totalMinutes)}</span>
        </p>
        <button
          type="button"
          onClick={onStart}
          aria-describedby={titleId}
          className="mp-btn mp-btn--ink mp-press w-full sm:w-auto"
        >
          Start test
        </button>
      </div>
    </Rise>
  );
}

function PracticeTestSelection() {
  const router = useRouter();
  const available = PRACTICE_TESTS.filter((t) => !t.comingSoon);
  const soon = PRACTICE_TESTS.filter((t) => t.comingSoon);

  return (
    <MpPage>
      <Rise as="header" className="mb-10 flex items-end justify-between gap-6 md:mb-14">
        <div className="min-w-0 max-w-[42rem]">
          <p className="mp-eyebrow mb-3" style={{ color: HUES.purple.c }}>
            Practice Test
          </p>
          <h1 className="mp-display">Test day, before test day.</h1>
          <p className="mp-lede mt-4 max-w-[34rem]">
            Full-length, timed practice that feels like the real thing: two adaptive modules per
            section, the Desmos calculator, and a scaled score at the end.
          </p>
        </div>
        <img
          src="/character/yoga-horse.png"
          alt=""
          className="pointer-events-none hidden w-[170px] shrink-0 select-none object-contain lg:block"
        />
      </Rise>

      {/* Two columns only once a card is wide enough for its module blocks. */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {available.map((test) => (
          <PracticeTestCard
            key={test.id}
            test={test}
            onStart={() => router.push(`/practice-test?test=${test.id}`)}
          />
        ))}
      </div>

      <MpSection title="On the way." sub="New tests land here as soon as they're ready.">
        <ul className="divide-y divide-[var(--mp-line)] border-y border-[var(--mp-line)]">
          {soon.map((test) => (
            <li
              key={test.id}
              className="flex flex-col gap-1 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
            >
              <div className="min-w-0">
                <p className="mp-h3">{test.name}</p>
                <p className="mt-1 text-[14px] leading-snug text-[var(--mp-muted)]">
                  {test.description}
                </p>
              </div>
              <span className="shrink-0 text-[13.5px] font-medium text-[var(--mp-muted)]">
                Coming soon
              </span>
            </li>
          ))}
          <li>
            <Link
              href="/ielts"
              className="group -mx-3 flex flex-col gap-1 rounded-[14px] px-3 py-5 outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[var(--mp-teal)] sm:flex-row sm:items-center sm:justify-between sm:gap-8 [@media(hover:hover)]:hover:bg-[var(--mp-panel)]"
            >
              <div className="min-w-0">
                <p className="mp-h3">IELTS Academic</p>
                <p className="mt-1 text-[14px] leading-snug text-[var(--mp-muted)]">
                  Reading, Listening and Writing practice, marked the moment you submit. Speaking is
                  next.
                </p>
              </div>
              <span
                className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold"
                style={{ color: HUES.teal.d }}
              >
                Open IELTS
                <ArrowRight
                  aria-hidden="true"
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </span>
            </Link>
          </li>
        </ul>
      </MpSection>

      <Rise className="mt-12 md:mt-16">
        <PreviousAttempts />
      </Rise>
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
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("darkMode");
      return saved === "true";
    }
    return false;
  });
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
        router.push("/sign-in");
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
        <div className="flex min-h-screen items-center justify-center bg-white text-gray-700">
          <div className="text-center">
            <p className="text-xl font-medium mb-4">Attempt not found.</p>
            <button
              onClick={exitToSelection}
              className="px-6 py-2 bg-black text-white rounded-full font-medium hover:bg-gray-800 transition-colors"
            >
              Back to practice tests
            </button>
          </div>
        </div>
      );
    }
    if (!attempt) return <SkeletonLoader />;
    return <TestResults attempt={attempt} onExitAction={exitToSelection} />;
  }

  if (isLoading) {
    return <SkeletonLoader />;
  }

  if (loadError || !currentQuestion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-gray-700">
        <div className="text-center">
          <p className="text-xl font-medium mb-4">{loadError ?? "Loading…"}</p>
          {loadError && (
            <button
              onClick={() => {
                setLoadError(null);
                router.push("/practice-test");
              }}
              className="px-6 py-2 bg-black text-white rounded-full font-medium hover:bg-gray-800 transition-colors"
            >
              Go back to test selection
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {currentQuestion && (
        <div className="flex flex-col min-h-dvh md:h-dvh max-w-[1920px] mx-auto bg-white dark:bg-gray-900 font-sans text-gray-900 dark:text-gray-100 overflow-auto md:overflow-hidden selection:bg-cyan-200 relative">
          {highlightMenu.visible && (
            <div
              className="dsat-highlight-toolbar fixed z-100 flex items-center gap-3 px-4 py-2 bg-white dark:bg-gray-800 rounded-full shadow-[0_4px_20px_rgba(0,0,0,0.15)] border border-gray-100 dark:border-gray-700 max-w-[90vw]"
              style={{
                top: highlightMenu.y,
                left: highlightMenu.x,
                transform: "translate(-50%, -100%)",
              }}
            >
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHighlight("bg-yellow-200/80")}
                className={`w-7 h-7 rounded-full bg-[#fde68a] border-2 transition-transform ${menuDisplayColor === "bg-yellow-200/80" ? "border-black" : "border-transparent"}`}
              />
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHighlight("bg-blue-200/80")}
                className={`w-7 h-7 rounded-full bg-[#bfdbfe] border-2 transition-transform ${menuDisplayColor === "bg-blue-200/80" ? "border-black" : "border-transparent"}`}
              />
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHighlight("bg-pink-200/80")}
                className={`w-7 h-7 rounded-full bg-[#fbcfe8] border-2 transition-transform ${menuDisplayColor === "bg-pink-200/80" ? "border-black" : "border-transparent"}`}
              />
              <div className="w-[1px] h-6 bg-gray-200 mx-1" />
              <div className="relative">
                <button
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowUnderlineSubmenu((v) => !v);
                  }}
                  className="p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                >
                  <UnderlineIcon size={18} />
                </button>
                {showUnderlineSubmenu && (
                  <div
                    onMouseDown={(e) => e.stopPropagation()}
                    className="absolute top-10 left-1/2 -translate-x-1/2 bg-white dark:bg-gray-800 rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.15)] border border-gray-100 dark:border-gray-700 py-1 w-16 z-50 flex flex-col items-center"
                  >
                    <button
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyUnderlineStyle("solid")}
                      className="w-full py-2.5 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg"
                    >
                      <span className="text-base font-serif border-b-2 border-gray-700 dark:border-gray-300 leading-none px-1">
                        U
                      </span>
                    </button>
                    <button
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyUnderlineStyle("dashed")}
                      className="w-full py-2.5 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg"
                    >
                      <span className="text-base font-serif border-b-2 border-dashed border-gray-700 dark:border-gray-300 leading-none px-1">
                        U
                      </span>
                    </button>
                    <button
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyUnderlineStyle("dotted")}
                      className="w-full py-2.5 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg"
                    >
                      <span className="text-base font-serif border-b-2 border-dotted border-gray-700 dark:border-gray-300 leading-none px-1">
                        U
                      </span>
                    </button>
                    <div className="w-8 h-px bg-gray-100 dark:bg-gray-700 my-1" />
                    <button
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyUnderlineStyle("none")}
                      className="w-full py-2 text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg"
                    >
                      None
                    </button>
                  </div>
                )}
              </div>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const text = currentSelection?.toString() || "";
                  navigator.clipboard.writeText(text).catch((err) => {
                    console.error("Clipboard write failed:", err);
                  });
                  setHighlightMenu({ visible: false, x: 0, y: 0 });
                }}
                className="p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
              >
                <Copy size={18} />
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  clearHighlights();
                  cleanupSelectionAndMenu();
                }}
                className="p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
              >
                <Trash2 size={18} />
              </button>
            </div>
          )}

          <style>{`
            .dsat-highlight {
              cursor: pointer;
              transition: opacity 0.15s ease;
            }
            .dsat-highlight:hover {
              opacity: 0.6;
            }
          `}</style>

          <header className="flex flex-wrap items-center justify-between gap-y-2 px-4 sm:px-6 py-3 sm:py-2.5 shrink-0 bg-white dark:bg-gray-900 z-40 relative border-b-2 border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3 sm:gap-6 w-auto sm:w-1/3 relative">
              <button
                onClick={handleGoBack}
                className="flex items-center gap-1.5 text-base sm:text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-gray-200 transition-colors"
              >
                <ChevronLeft
                  size={18}
                  strokeWidth={2}
                  className="w-[18px] h-[18px] sm:w-[16px] sm:h-[16px]"
                />{" "}
                Go back
              </button>
              <div className="relative">
                <button
                  onClick={() => setShowDirections(!showDirections)}
                  className="directions-btn flex items-center gap-1.5 text-base sm:text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-gray-200 transition-colors"
                >
                  Directions{" "}
                  <ChevronDown
                    size={16}
                    strokeWidth={2}
                    className="mt-0.5 w-[16px] h-[16px] sm:w-[14px] sm:h-[14px]"
                  />
                </button>
                {showDirections && (
                  <div className="directions-menu absolute top-10 left-0 w-[90vw] max-w-[550px] bg-white dark:bg-gray-800 rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.15)] border border-gray-200 dark:border-gray-700 p-6 z-50 text-[15px] leading-relaxed text-gray-800 dark:text-gray-200">
                    The questions in this section address a number of important
                    reading and writing skills. Each question includes one or
                    more passages, which may include a table or graph. Read each
                    passage and question carefully, and then choose the best
                    answer to the question based on the passage(s).
                    <br />
                    <br />
                    All questions in this section are multiple-choice with four
                    answer choices. Each question has a single best answer.
                  </div>
                )}
              </div>
            </div>

            <div className="order-3 sm:order-none flex flex-col items-center justify-center w-full sm:w-1/3 pt-2 sm:pt-0">
              <div className="text-[20px] font-bold tracking-wide text-black dark:text-gray-100 mb-1.5 h-7 flex items-center">
                {isTimerHidden ? (
                  <Clock
                    size={20}
                    className="text-gray-400 dark:text-gray-500"
                  />
                ) : (
                  formatTime(timeRemaining)
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsTimerPaused(!isTimerPaused)}
                  className="w-9 h-9 flex items-center justify-center border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-full transition-colors"
                >
                  {isTimerPaused ? (
                    <Play
                      size={12}
                      strokeWidth={2.5}
                      className="text-gray-500 dark:text-gray-400 fill-gray-500 dark:fill-gray-400"
                    />
                  ) : (
                    <Pause
                      size={12}
                      strokeWidth={2.5}
                      className="text-gray-500 dark:text-gray-400 fill-gray-500 dark:fill-gray-400"
                    />
                  )}
                </button>
                <button
                  onClick={() => setIsTimerHidden(!isTimerHidden)}
                  className="px-3 py-0.5 border border-gray-200 dark:border-gray-600 rounded-full text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  {isTimerHidden ? "Show" : "Hide"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 sm:gap-3 w-auto sm:w-1/3 relative">
              <button
                onClick={() => setIsHighlightActive(!isHighlightActive)}
                className={`flex flex-col items-center justify-center rounded-2xl px-5 py-1.5 transition-colors ${isHighlightActive ? "bg-cyan-100/50 text-cyan-400" : "text-gray-500 hover:text-black hover:bg-gray-50"}`}
              >
                <Highlighter
                  size={16}
                  strokeWidth={2.5}
                  className={
                    isHighlightActive ? "text-cyan-400" : "text-gray-500"
                  }
                />
                <span
                  className="text-[10px] font-bold tracking-wide mt-0.5"
                  style={{ color: isHighlightActive ? "#2DD4BF" : "" }}
                >
                  Highlight
                </span>
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  className="more-btn flex flex-col items-center justify-center text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-2xl px-3 py-1.5 transition-colors"
                >
                  <MoreVertical size={16} strokeWidth={2.5} />
                  <span className="text-[10px] font-bold tracking-wide mt-1">
                    More
                  </span>
                </button>
                {showMoreMenu && (
                  <div className="more-menu absolute top-14 right-0 w-64 bg-white dark:bg-gray-800 rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-gray-100 dark:border-gray-700 py-2 z-50">
                    <button
                      onClick={toggleFullscreen}
                      className="w-full flex items-center gap-3 px-4 py-3 text-[15px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      {isFullscreen ? (
                        <Minimize2
                          size={18}
                          className="text-gray-400 dark:text-gray-500"
                        />
                      ) : (
                        <Maximize2
                          size={18}
                          className="text-gray-400 dark:text-gray-500"
                        />
                      )}
                      {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                    </button>
                    <button className="w-full flex items-center gap-3 px-4 py-3 text-[15px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <Command
                        size={18}
                        className="text-gray-400 dark:text-gray-500"
                      />{" "}
                      Keyboard shortcuts
                    </button>
                    <button
                      onClick={toggleDarkMode}
                      className="w-full flex items-center gap-3 px-4 py-3 text-[15px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      <Moon
                        size={18}
                        className="text-gray-400 dark:text-gray-500"
                      />{" "}
                      Switch to
                      {isDarkMode ? " light mode" : " dark mode"}
                    </button>
                    <button className="w-full flex items-center gap-3 px-4 py-3 text-[15px] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <AlertCircle
                        size={18}
                        className="text-gray-400 dark:text-gray-500"
                      />{" "}
                      Bug Report
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 ml-2">
                <div className="flex items-center gap-1.5 rounded-full px-3 py-1 bg-white">
                  <span className="text-sm font-semibold text-gray-700">
                    #{currentQuestion?.question_id || "N/A"}
                  </span>
                </div>
                {currentQuestion?.difficulty && (
                  <div className="flex items-center gap-1.5 rounded-full px-3 py-1 bg-white">
                    <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                      {currentQuestion.difficulty}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="flex flex-col flex-1 min-h-0 overflow-auto md:overflow-hidden relative">
            <div className="w-full flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
              {isMath ? (
                // Math: question pane + full-height calculator pane
                <div className="flex flex-1 min-h-0 w-full bg-white dark:bg-gray-900">
                  {/* Question pane */}
                  <div className="flex-1 min-w-0 flex flex-col overflow-y-auto">
                    {/* Toolbar */}
                    <div className="sticky top-0 z-10 px-6 md:px-8 py-3 bg-white dark:bg-gray-900 w-full max-w-3xl mx-auto">
                      <div className="flex items-center justify-between gap-2 bg-gray-100 dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 rounded-full px-2 py-1.5">
                        <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                          <div className="bg-black text-white w-8 h-8 rounded-full text-[15px] font-bold flex items-center justify-center shrink-0">
                            {currentQuestionIndex + 1}
                          </div>
                          <button
                            onClick={toggleMarkForReview}
                            className={`flex items-center gap-2 text-sm font-semibold px-3 py-1.5 rounded-full border-2 whitespace-nowrap transition-colors ${
                              markedQuestions.has(currentQuestion.question_id)
                                ? "bg-gray-900 border-gray-900 text-white"
                                : "border-transparent text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                            }`}
                          >
                            <Bookmark
                              size={16}
                              strokeWidth={2.5}
                              className={
                                markedQuestions.has(currentQuestion.question_id)
                                  ? "text-white fill-white"
                                  : "text-gray-600"
                              }
                            />
                            <span className="hidden sm:inline">
                              Mark for Review
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label="Copy question"
                            onClick={copyCurrentQuestion}
                            className="w-9 h-9 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 border-2 border-transparent hover:border-gray-300 dark:hover:border-gray-600 transition-colors rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                          >
                            <Copy size={16} strokeWidth={2} />
                          </button>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => setIsCrossOutMode(!isCrossOutMode)}
                            className={`w-9 h-9 rounded-full flex items-center justify-center relative border-2 transition-colors ${
                              isCrossOutMode
                                ? "bg-sky-400 border-sky-500 text-white"
                                : "border-transparent text-gray-900 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                            }`}
                          >
                            <span className="font-sans font-bold text-xs">
                              S
                            </span>
                            <div className="absolute w-[16px] h-[1.5px] bg-current -rotate-45" />
                          </button>
                          <button
                            onClick={() => setShowCalculator(!showCalculator)}
                            className={`px-3 py-1.5 rounded-full border-2 text-sm font-semibold transition-colors ${
                              showCalculator
                                ? "bg-sky-400 border-sky-500 text-white"
                                : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                            }`}
                          >
                            Calculator
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Question content */}
                    <div
                      className={`${showCalculator ? "" : "mx-auto"} px-6 md:px-8 pb-8 pt-2 w-full max-w-3xl`}
                    >
                      {isQuestionLoading ? (
                        <QuestionSkeletonBlock />
                      ) : (
                        <>
                          <div className="mb-6 text-[17px] sm:text-[19px] font-serif text-[#1C1C1E] dark:text-gray-100 leading-relaxed">
                            {currentQuestion.question}
                          </div>

                          {graphicsBlock}
                          {tableBlock}

                          {currentQuestion.choices &&
                          Object.keys(currentQuestion.choices).length > 0 ? (
                            <div className="space-y-3">
                              {Object.entries(currentQuestion.choices).map(
                                ([key, value]) => {
                                  const isSelected =
                                    answerForCurrentQuestion === key;
                                  const isHighlighted =
                                    highlightedAnswer === key ||
                                    (isSelected && !isCurrentAnswerChecked);
                                  const isEliminated =
                                    eliminatedChoices.has(key);
                                  const isPreviouslyWrong =
                                    wrongAnswerChoices[
                                      currentQuestion.question_id
                                    ]?.includes(key) ?? false;
                                  const isCorrectOption =
                                    isCorrectAnswerLocked &&
                                    key === currentQuestion.correct_answer;

                                  const borderClass = isPreviouslyWrong
                                    ? "border-red-500"
                                    : isCorrectOption
                                      ? "border-green-500"
                                      : isHighlighted
                                        ? "border-sky-500"
                                        : isEliminated
                                          ? "border-gray-300 bg-gray-50/40"
                                          : "border-gray-600 hover:border-gray-900";
                                  const bgClass = isPreviouslyWrong
                                    ? "bg-red-50 dark:bg-red-900/20"
                                    : isCorrectOption
                                      ? "bg-green-50 dark:bg-green-900/20"
                                      : "bg-white dark:bg-gray-800";
                                  const textClass = isEliminated
                                    ? "text-gray-400 line-through"
                                    : "text-[#1C1C1E] dark:text-gray-100";

                                  return (
                                    <div
                                      key={key}
                                      onClick={() => handleAnswerHighlight(key)}
                                      className={`group relative flex items-center gap-3 px-4 py-3 rounded-lg border-2 transition-[border-color,background-color,box-shadow] duration-160 min-w-0 ${isCorrectAnswerLocked ? "cursor-default" : "cursor-pointer"} ${borderClass} ${bgClass}`}
                                    >
                                      <div
                                        className={`flex items-center justify-center w-7 h-7 rounded-full shrink-0 text-sm font-bold font-sans ${
                                          isCorrectOption
                                            ? "bg-green-600 text-white"
                                            : isPreviouslyWrong
                                              ? "bg-red-600 text-white"
                                              : isHighlighted
                                                ? "bg-sky-500 text-white"
                                                : isSelected
                                                  ? "bg-black text-white"
                                                  : isEliminated
                                                    ? "border-2 border-gray-300 text-gray-400"
                                                    : "border-2 border-gray-600 text-[#1C1C1E] dark:text-gray-100"
                                        }`}
                                      >
                                        {isCorrectOption ? (
                                          <Check size={16} strokeWidth={3} />
                                        ) : isPreviouslyWrong ? (
                                          <X size={16} strokeWidth={3} />
                                        ) : (
                                          key
                                        )}
                                      </div>

                                      {currentQuestion.choice_graphics?.[
                                        key
                                      ] ? (
                                        <img
                                          src={
                                            currentQuestion.choice_graphics[key]
                                          }
                                          alt={`Choice ${key}`}
                                          className="h-auto max-w-full"
                                        />
                                      ) : (
                                        <span
                                          className={`text-[17px] sm:text-[19px] font-serif leading-relaxed flex-1 min-w-0 ${textClass}`}
                                        >
                                          {value}
                                        </span>
                                      )}

                                      {isHighlighted &&
                                        !isPreviouslyWrong &&
                                        !isCorrectAnswerLocked && (
                                          <button
                                            type="button"
                                            onClick={(event) => {
                                              event.stopPropagation();
                                              checkCurrentAnswer();
                                            }}
                                            className="flex items-center justify-center px-4 py-2 shrink-0 bg-sky-500 hover:bg-sky-600 border-2 border-sky-600 rounded-full transition-colors ml-2 text-white text-sm font-semibold"
                                          >
                                            Check
                                          </button>
                                        )}

                                      {isCrossOutMode && (
                                        <button
                                          onClick={(e) =>
                                            toggleElimination(e, key)
                                          }
                                          className="flex items-center justify-center w-9 h-9 shrink-0 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full ml-2"
                                        >
                                          <div className="relative flex items-center justify-center w-6 h-6 rounded-full border-2 border-gray-500 text-gray-600 text-[11px] font-bold font-sans">
                                            {key}
                                            <div className="absolute w-full h-[1.5px] bg-current -rotate-45" />
                                          </div>
                                        </button>
                                      )}
                                    </div>
                                  );
                                },
                              )}
                            </div>
                          ) : (
                            <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-lg">
                              <p className="text-gray-600 dark:text-gray-400">
                                Enter your answer below.
                              </p>
                              <input
                                value={
                                  selectedAnswers[currentQuestionIndex] ?? ""
                                }
                                onChange={(e) =>
                                  handleAnswerSelect(e.target.value)
                                }
                                placeholder="Enter your answer"
                                className="mt-4 w-full max-w-xs p-4 rounded border-2 border-gray-300 font-mono text-xl text-center dark:bg-gray-900"
                              />
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Calculator pane: full height, no padding */}
                  <AnimatePresence>
                    {showCalculator && (
                      <motion.aside
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: "50%", opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: "easeInOut" }}
                        className="hidden md:flex flex-col shrink-0 border-l-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden"
                      >
                        <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-200 dark:border-gray-700 shrink-0">
                          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                            Graphing Calculator
                          </h3>
                          <button
                            onClick={() => setShowCalculator(false)}
                            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                          >
                            <X
                              size={18}
                              className="text-gray-600 dark:text-gray-400"
                            />
                          </button>
                        </div>
                        <div className="flex-1 min-h-0">
                          <DesmosCalculator />
                        </div>
                      </motion.aside>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                // Reading & Writing: Split pane layout
                <>
                  <div
                    style={
                      !isMobile ? { width: `${leftPaneWidth}%` } : undefined
                    }
                    className={`passage-content w-full md:w-auto shrink-0 md:shrink p-6 sm:p-8 md:p-10 overflow-y-auto md:overflow-y-auto bg-white dark:bg-gray-900 ${isHighlightActive ? "cursor-text" : "cursor-default"}`}
                    onMouseUp={handleTextSelection}
                    onClick={handleWordDoubleClick}
                  >
                    {isQuestionLoading ? (
                      <PassageSkeletonBlock />
                    ) : (
                      <div
                        ref={passageRef}
                        className="max-w-3xl mx-auto md:mx-0 text-[17px] sm:text-[19px] leading-[1.7] text-[#1C1C1E] dark:text-gray-100 font-serif"
                      >
                        {memoizedPassage && (
                          <div className="mb-6">{memoizedPassage}</div>
                        )}
                        {currentQuestion.has_graphic &&
                          currentQuestion.graphics &&
                          currentQuestion.graphics.length > 0 && (
                            <div className="my-4">
                              {currentQuestion.graphics.map((graphic, idx) => {
                                const zoom = imageZoomLevels[idx] ?? 100;
                                const imagePath =
                                  typeof graphic === "string"
                                    ? graphic
                                    : graphic.image_path;
                                return (
                                  <div
                                    key={idx}
                                    className="mb-6 flex items-start gap-3"
                                  >
                                    {imagePath && (
                                      <div className="flex-1 min-w-0 overflow-auto">
                                        <img
                                          src={imagePath}
                                          alt="Question graphic"
                                          style={{ width: `${zoom}%` }}
                                          className="h-auto rounded-lg border border-gray-200 transition-[width] duration-150"
                                          onError={(e) => {
                                            (
                                              e.target as HTMLImageElement
                                            ).style.display = "none";
                                          }}
                                        />
                                      </div>
                                    )}
                                    <div className="flex flex-col gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => adjustImageZoom(idx, 20)}
                                        disabled={zoom >= 200}
                                        aria-label="Zoom in"
                                        className="w-9 h-9 flex items-center justify-center border-2 border-gray-200 hover:bg-gray-50 rounded-full transition-colors disabled:opacity-40 disabled:hover:bg-transparent text-gray-600"
                                      >
                                        <ZoomIn size={16} strokeWidth={2} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          adjustImageZoom(idx, -20)
                                        }
                                        disabled={zoom <= 50}
                                        aria-label="Zoom out"
                                        className="w-9 h-9 flex items-center justify-center border-2 border-gray-200 hover:bg-gray-50 rounded-full transition-colors disabled:opacity-40 disabled:hover:bg-transparent text-gray-600"
                                      >
                                        <ZoomOut size={16} strokeWidth={2} />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                      </div>
                    )}
                  </div>

                  {isMobile ? (
                    <div className="h-px w-full bg-gray-200 dark:bg-gray-700 shrink-0" />
                  ) : (
                    <div
                      role="separator"
                      aria-orientation="vertical"
                      className="group hidden md:flex w-3 relative flex-col items-center justify-center shrink-0 z-10 cursor-col-resize"
                      onMouseDown={handleMouseDown}
                    >
                      <div
                        className={`absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 transition-colors ${isResizing ? "bg-sky-400" : "bg-gray-200 dark:bg-gray-700 group-hover:bg-gray-300 dark:group-hover:bg-gray-600"}`}
                      />
                      <div
                        className={`relative w-2 h-10 rounded-full transition-colors ${isResizing ? "bg-sky-400" : "bg-gray-300 dark:bg-gray-600 group-hover:bg-gray-400 dark:group-hover:bg-gray-500"}`}
                      />
                    </div>
                  )}

                  <div
                    style={
                      !isMobile
                        ? {
                            width: `${100 - leftPaneWidth}%`,
                          }
                        : undefined
                    }
                    className="w-full md:w-auto bg-white dark:bg-gray-900 flex flex-col relative overflow-auto md:overflow-hidden"
                  >
                    <div className="px-6 md:px-8 py-3 bg-white dark:bg-gray-900 sticky top-0 z-10">
                      <div className="flex items-center justify-between gap-2 bg-gray-100 dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 rounded-full px-2 py-1.5">
                        <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                          <div className="bg-black text-white w-8 h-8 rounded-full text-[15px] font-bold flex items-center justify-center shrink-0">
                            {currentQuestionIndex + 1}
                          </div>

                          <button
                            onClick={toggleMarkForReview}
                            className={`flex items-center gap-2 text-sm font-semibold transition-colors px-3 py-1.5 rounded-full border-2 whitespace-nowrap ${markedQuestions.has(currentQuestion.question_id) ? "bg-gray-900 dark:bg-gray-700 border-gray-900 dark:border-gray-600 text-white" : "border-transparent text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-200 dark:hover:bg-gray-700"}`}
                          >
                            <Bookmark
                              size={16}
                              strokeWidth={2.5}
                              className={
                                markedQuestions.has(currentQuestion.question_id)
                                  ? "text-white fill-white shrink-0"
                                  : "text-gray-600 shrink-0"
                              }
                            />
                            <span className="hidden sm:inline">
                              Mark for Review
                            </span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={copyCurrentQuestion}
                            className="w-9 h-9 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 border-2 border-transparent hover:border-gray-300 dark:hover:border-gray-600 transition-colors rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                          >
                            <Copy size={16} strokeWidth={2} />
                          </button>

                          <button
                            onClick={() => setIsCrossOutMode(!isCrossOutMode)}
                            className={`w-9 h-9 rounded-full flex items-center justify-center relative border-2 transition-colors ${isCrossOutMode ? "bg-sky-400 border-sky-500 text-white" : "border-transparent text-gray-900 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-200 dark:hover:bg-gray-700"}`}
                          >
                            <span className="font-sans font-bold text-xs">
                              S
                            </span>
                            <div className="absolute w-[16px] h-[1.5px] bg-current -rotate-45" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div
                      ref={questionRef}
                      className={`p-5 sm:p-6 md:p-8 pt-5 sm:pt-6 pb-6 overflow-y-auto flex-1 ${isHighlightActive ? "cursor-text" : "cursor-default"}`}
                      onMouseUp={handleTextSelection}
                      onClick={handleWordDoubleClick}
                    >
                      {isQuestionLoading ? (
                        <QuestionSkeletonBlock />
                      ) : (
                        <div className="max-w-3xl mx-auto md:mx-0">
                          {(currentQuestion.prompt ||
                            currentQuestion.question) && (
                            <div className="mb-6 text-[17px] sm:text-[19px] font-serif text-[#1C1C1E] dark:text-gray-100 leading-relaxed">
                              {currentQuestion.prompt ||
                                currentQuestion.question}
                            </div>
                          )}

                          {currentQuestion.choices &&
                          Object.keys(currentQuestion.choices).length > 0 ? (
                            <div className="space-y-3">
                              {Object.entries(currentQuestion.choices).map(
                                ([key, value]) => {
                                  const isSelected =
                                    answerForCurrentQuestion === key;
                                  const isHighlighted =
                                    highlightedAnswer === key ||
                                    (isSelected && !isCurrentAnswerChecked);
                                  const isEliminated =
                                    eliminatedChoices.has(key);
                                  const isPreviouslyWrong =
                                    wrongAnswerChoices[
                                      currentQuestion.question_id
                                    ]?.includes(key) ?? false;
                                  const isCorrectOption =
                                    isCorrectAnswerLocked &&
                                    key === currentQuestion.correct_answer;

                                  let borderClass = "border-gray-400";
                                  let bgClass = "bg-white dark:bg-gray-800";
                                  let textClass = isEliminated
                                    ? "text-gray-400 dark:text-gray-500 line-through"
                                    : "text-[#1C1C1E] dark:text-gray-100";

                                  if (isPreviouslyWrong) {
                                    borderClass = "border-red-500";
                                    bgClass = "bg-red-50 dark:bg-red-900/20";
                                  } else if (isCorrectOption) {
                                    borderClass = "border-green-500";
                                    bgClass =
                                      "bg-green-50 dark:bg-green-900/20";
                                  } else if (isHighlighted) {
                                    borderClass = "border-sky-500";
                                    bgClass = "bg-white dark:bg-gray-800";
                                  } else if (!isEliminated) {
                                    borderClass =
                                      "border-gray-600 hover:border-gray-900";
                                  } else {
                                    borderClass =
                                      "border-gray-300 bg-gray-50/40";
                                  }

                                  return (
                                    <div
                                      key={key}
                                      onClick={() => handleAnswerHighlight(key)}
                                      className={`group relative flex items-center gap-3 px-4 py-3 rounded-lg border-2 transition-[border-color,background-color,box-shadow] duration-160 ${borderClass} ${bgClass} min-w-0 ${isCorrectAnswerLocked ? "cursor-default" : "cursor-pointer"}`}
                                    >
                                      <div
                                        className={`flex items-center justify-center w-7 h-7 rounded-full shrink-0 text-sm font-bold font-sans transition-colors ${
                                          isCorrectOption
                                            ? "bg-green-600 text-white"
                                            : isPreviouslyWrong
                                              ? "bg-red-600 text-white"
                                              : isHighlighted
                                                ? "bg-sky-500 text-white"
                                                : isSelected
                                                  ? "bg-black text-white"
                                                  : isEliminated
                                                    ? "border-2 border-gray-300 text-gray-400"
                                                    : "border-2 border-gray-600 text-[#1C1C1E] dark:text-gray-100"
                                        }`}
                                      >
                                        {isCorrectOption ? (
                                          <Check size={16} strokeWidth={3} />
                                        ) : isPreviouslyWrong ? (
                                          <X size={16} strokeWidth={3} />
                                        ) : (
                                          key
                                        )}
                                      </div>

                                      {currentQuestion.choice_graphics?.[
                                        key
                                      ] ? (
                                        <img
                                          src={
                                            currentQuestion.choice_graphics[key]
                                          }
                                          alt={`Choice ${key}`}
                                          className="h-auto max-w-full"
                                        />
                                      ) : (
                                        <span
                                          className={`text-[17px] sm:text-[19px] font-serif leading-relaxed flex-1 min-w-0 ${textClass}`}
                                        >
                                          {value}
                                        </span>
                                      )}

                                      {isHighlighted &&
                                        !isPreviouslyWrong &&
                                        !isCorrectAnswerLocked && (
                                          <button
                                            type="button"
                                            onClick={(event) => {
                                              event.stopPropagation();
                                              checkCurrentAnswer();
                                            }}
                                            className="flex items-center justify-center px-4 py-2 shrink-0 bg-sky-500 hover:bg-sky-600 border-2 border-sky-600 rounded-full transition-colors ml-2 text-white text-sm font-semibold"
                                          >
                                            Check
                                          </button>
                                        )}

                                      {isCrossOutMode && (
                                        <button
                                          onClick={(e) =>
                                            toggleElimination(e, key)
                                          }
                                          className="flex items-center justify-center w-9 h-9 shrink-0 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors relative ml-2"
                                        >
                                          <div
                                            className={`relative flex items-center justify-center w-6 h-6 rounded-full border-2 text-[11px] font-bold font-sans ${isEliminated ? "border-gray-400 dark:border-gray-600 text-gray-400 dark:text-gray-500" : "border-gray-500 dark:border-gray-400 text-gray-600 dark:text-gray-300 group-hover:border-gray-800 dark:group-hover:border-gray-300 group-hover:text-gray-800 dark:group-hover:text-gray-200"}`}
                                          >
                                            {key}
                                            <div className="absolute w-full h-[1.5px] bg-current -rotate-45" />
                                          </div>
                                        </button>
                                      )}
                                    </div>
                                  );
                                },
                              )}
                            </div>
                          ) : (
                            <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-lg">
                              <p className="text-gray-600 dark:text-gray-400">
                                This is a student-produced response question.
                                Enter your answer in the grid provided.
                              </p>
                              <input
                                value={
                                  selectedAnswers[currentQuestionIndex] ?? ""
                                }
                                onChange={(e) =>
                                  handleAnswerSelect(e.target.value)
                                }
                                placeholder="Enter your answer"
                                className="mt-4 w-full max-w-xs p-4 rounded border-2 border-gray-300 font-mono text-xl text-center dark:bg-gray-900"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </main>

          <footer className="flex flex-wrap items-center justify-between gap-y-2 px-4 sm:px-6 py-2.5 sm:py-3 border-t-2 border-gray-200 dark:border-gray-700 shrink-0 bg-white dark:bg-gray-900 relative z-50">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={() => setShowQuestionBank(!showQuestionBank)}
                className="question-bank-btn flex items-center gap-2 text-white bg-black px-4 py-2 rounded-full text-sm font-semibold transition-colors hover:bg-gray-800"
              >
                <span>
                  {currentQuestionIndex + 1} of {questions.length}
                </span>
                <ChevronDown
                  size={16}
                  strokeWidth={2.5}
                  className={showQuestionBank ? "rotate-180" : ""}
                />
              </button>

              {questionAttempts.length > 0 && (
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className="p-2.5 bg-white dark:bg-gray-800 border border-gray-200/60 dark:border-gray-700 rounded-full text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50/80 dark:hover:bg-gray-700 transition-[border-color,background-color,color,box-shadow,transform] duration-160 active:scale-95 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
                >
                  <History size={16} strokeWidth={2} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3 relative overflow-x-auto max-w-full no-scrollbar">
              <button
                onClick={() => setShowInfo(!showInfo)}
                className="info-btn p-2 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 border-2 border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 rounded-full transition-colors"
              >
                <Info size={16} strokeWidth={2} />
              </button>

              <button
                onClick={handlePrevious}
                disabled={currentQuestionIndex === 0}
                className="px-5 py-1.5 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-gray-100 hover:border-gray-400 dark:hover:border-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-full text-sm font-bold disabled:opacity-50 transition-colors"
              >
                Previous
              </button>

              <button
                onClick={handleNext}
                className="px-5 py-1.5 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-gray-100 hover:border-gray-400 dark:hover:border-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-full text-sm font-bold transition-colors"
              >
                {currentQuestionIndex === questions.length - 1
                  ? "Submit Module"
                  : "Next"}
              </button>
            </div>

            {showInfo && (
              <div className="info-menu absolute bottom-20 right-4 sm:right-[350px] w-[calc(100vw-2rem)] max-w-72 bg-white dark:bg-gray-800 rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.15)] border border-gray-200 dark:border-gray-700 p-4 z-50">
                <h4 className="font-bold text-gray-900 dark:text-gray-100 mb-3 border-b border-gray-100 dark:border-gray-700 pb-2">
                  Question Details
                </h4>
                <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-semibold shrink-0">Question ID:</span>
                    <span className="flex-1 min-w-0 text-right">
                      {currentQuestion?.question_id || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-semibold shrink-0">Domain:</span>
                    <span className="flex-1 min-w-0 text-right">
                      {currentQuestion?.domain || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-semibold shrink-0">Skill:</span>
                    <span className="flex-1 min-w-0 text-right">
                      {currentQuestion?.skill || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-semibold shrink-0">Difficulty:</span>
                    <span className="flex-1 min-w-0 text-right">
                      {currentQuestion?.difficulty || "N/A"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {showQuestionBank && (
              <div className="absolute bottom-20 left-4 sm:left-6 w-[calc(100vw-2rem)] max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.15)] border border-gray-200 dark:border-gray-700 p-4 z-50 max-h-96 overflow-y-auto">
                <h4 className="font-bold text-gray-900 dark:text-gray-100 mb-3 border-b border-gray-100 dark:border-gray-700 pb-2">
                  Question Navigator
                </h4>
                <div className="grid grid-cols-5 gap-2">
                  {questions.map((question, index) => {
                    const hasWrongAnswer =
                      (wrongAnswerChoices[question.question_id]?.length ?? 0) >
                      0;
                    return (
                      <button
                        key={index}
                        onClick={() => {
                          clearHighlights();
                          setCurrentQuestionIndex(index);
                          setSelectedAnswer("");
                          setHighlightedAnswer("");
                          setEliminatedChoices(new Set());
                          setShowQuestionBank(false);
                        }}
                        className={`w-10 h-10 rounded-full text-sm font-bold transition-colors ${
                          hasWrongAnswer
                            ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-2 border-red-300 dark:border-red-600"
                            : index === currentQuestionIndex
                              ? "bg-black dark:bg-gray-600 text-white"
                              : selectedAnswers[index]
                                ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-2 border-green-300 dark:border-green-600"
                                : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                        }`}
                      >
                        {index + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Fdffd ff*/}
              </div>
            )}
          </footer>

          <AnimatePresence>
            {showCopyToast && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.9 }}
                className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-black/90 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg z-200"
              >
                {toastMessage}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </>
  );
}
