"use client";

import { auth, db } from "@/lib/firebase";
import { Spinner } from "./auth-ui";
import type { Auth } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { BestSatScoreSection } from "./steps/best-sat-score-section";
import { BestSatScoreTotal } from "./steps/best-sat-score-total";
import { ChildGraduationYear } from "./steps/child-graduation-year";
import { DomainPerformance } from "./steps/domain-performance";
import { GoalScore } from "./steps/goal-score";
import { GraduationYear } from "./steps/graduation-year";
import { HowDidYouHear } from "./steps/how-did-you-hear";
import { ProvinceCitySelector } from "./steps/province-city-selector";
import { RoleSelection } from "./steps/role-selection";
import { SatTestDates } from "./steps/sat-test-dates";
import { SchoolSatStudents } from "./steps/school-sat-students";
import { StudentsTutored } from "./steps/students-tutored";
import { notifySignupProfile } from "@/lib/signup-notify";

export type UserRole = "student" | "parent" | "tutor" | "teacher";

export interface OnboardingData {
  role?: UserRole;
  parentName?: string;
  school?: string;
  grade?: string;
  classLetter?: string;
  graduationYear?: string;
  childGraduationYear?: string;
  studentsTutored?: string;
  schoolSatStudents?: string;
  satTestDates?: string[];
  bestRwScore?: number;
  bestRwDate?: string;
  bestMathScore?: number;
  bestMathDate?: string;
  bestTotalScore?: number;
  goalScore?: number;
  howDidYouHear?: string;
  name?: string;
  email?: string;
  domainPerformance?: {
    craftStructure?: number;
    informationIdeas?: number;
    standardEnglish?: number;
    expressionOfIdeas?: number;
    algebra?: number;
    advancedMath?: number;
    problemSolving?: number;
    geometryTrig?: number;
  };
}

interface OnboardingFlowProps {
  onComplete?: () => void;
}

const customEase = [0.16, 1, 0.3, 1] as const;

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 32 : -32,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: {
      duration: 0.4,
      ease: customEase,
    },
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 32 : -32,
    opacity: 0,
    transition: {
      duration: 0.15,
      ease: customEase,
    },
  }),
};

type StepId =
  | "role"
  | "school"
  | "graduation"
  | "childGraduation"
  | "studentsTutored"
  | "schoolSatStudents"
  | "dates"
  | "bestSection"
  | "bestTotal"
  | "domains"
  | "goal"
  | "heard";

/** The steps each role walks through, in order. Everything else derives from this. */
const STEPS: Record<UserRole, StepId[]> = {
  student: ["role", "school", "graduation", "dates", "bestSection", "domains", "goal", "heard"],
  parent: ["role", "childGraduation", "dates", "bestTotal", "goal", "heard"],
  tutor: ["role", "studentsTutored", "dates", "bestTotal", "goal", "heard"],
  teacher: ["role", "schoolSatStudents", "dates", "bestTotal", "goal", "heard"],
};

const inRange = (n: number | undefined, min: number, max: number) =>
  n === undefined || (Number.isFinite(n) && n >= min && n <= max);

export function OnboardingFlow({ onComplete }: OnboardingFlowProps = {}) {
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(0);
  const [data, setData] = useState<OnboardingData>({});
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [saveError, setSaveError] = useState("");
  const completingRef = useRef(false);
  // The parent passes a new callback on every render; keep the latest without re-running effects.
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Fetch user data from Firebase on mount
  useEffect(() => {
    const fetchUserData = async () => {
      const currentUser = auth ? (auth as Auth).currentUser : null;
      if (!currentUser || !db) {
        setLoading(false);
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          setData((prev) => ({
            ...prev,
            name: userData.name || "",
            email: userData.email || currentUser.email || "",
          }));

          // If user has already completed onboarding, skip it
          if (userData.onboardingCompleted) {
            onCompleteRef.current?.();
          }
        } else {
          // If no user doc exists, create one with basic info
          await setDoc(doc(db, "users", currentUser.uid), {
            email: currentUser.email,
            createdAt: new Date().toISOString(),
          });
          setData((prev) => ({
            ...prev,
            email: currentUser.email || "",
          }));
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  // Save onboarding data to Firebase
  const saveToFirebase = async (): Promise<boolean> => {
    if (!auth?.currentUser || !db) return false;

    const currentUser = auth.currentUser;

    // Filter out undefined values before saving
    const filteredData = Object.fromEntries(
      Object.entries(data).filter(([_, value]) => value !== undefined),
    );

    try {
      await setDoc(
        doc(db, "users", currentUser.uid),
        {
          ...filteredData,
          email: currentUser.email,
          onboardingCompleted: true,
          onboardingCompletedAt: new Date().toISOString(),
        },
        { merge: true },
      );
      return true;
    } catch (error) {
      console.error("Error saving onboarding data:", error);
      return false;
    }
  };

  const updateData = (newData: Partial<OnboardingData>) => {
    setData((prev) => ({ ...prev, ...newData }));
  };

  const steps: StepId[] = data.role ? STEPS[data.role] : ["role"];
  // Before a role is picked, count the longest path so the bar doesn't jump back.
  const totalSteps = data.role ? steps.length : STEPS.student.length;
  const stepId: StepId = steps[currentStep] ?? "role";
  const isLastStep = !!data.role && currentStep === steps.length - 1;

  // A step's own input and the window listener can both answer one Enter press.
  // Moving only from the step they both saw keeps that from skipping a step.
  const moveFrom = (from: number, delta: 1 | -1) => {
    setDirection(delta);
    setCurrentStep((prev) =>
      prev === from
        ? Math.min(Math.max(prev + delta, 0), steps.length - 1)
        : prev,
    );
  };
  const handleNext = () => moveFrom(currentStep, 1);
  const handleBack = () => moveFrom(currentStep, -1);

  const handleComplete = async () => {
    if (completingRef.current) return;
    completingRef.current = true;
    setCompleting(true);
    setSaveError("");
    if (await saveToFirebase()) {
      // Add the answers to this account's Discord signup message.
      if (auth?.currentUser) void notifySignupProfile(auth.currentUser);
      onCompleteRef.current?.();
      return;
    }
    completingRef.current = false;
    setCompleting(false);
    setSaveError(
      "We couldn't save your answers. Check your connection and try again.",
    );
  };

  const canGoBack = () => currentStep > 0;

  const canGoNext = () => {
    switch (stepId) {
      case "role":
        return !!data.role;
      case "school":
        return !!data.parentName?.trim() && !!data.school?.trim();
      case "graduation":
        return !!data.graduationYear;
      case "childGraduation":
        return !!data.childGraduationYear;
      case "studentsTutored":
        return !!data.studentsTutored?.trim();
      case "schoolSatStudents":
        return !!data.schoolSatStudents?.trim();
      case "dates":
        return !!data.satTestDates?.length;
      case "goal":
        return (
          !!data.goalScore && data.goalScore >= 400 && data.goalScore <= 1600
        );
      // Scores are optional, but a typed one must be real
      case "bestTotal":
        return inRange(data.bestTotalScore, 400, 1600);
      case "bestSection":
        return (
          inRange(data.bestRwScore, 200, 800) &&
          inRange(data.bestMathScore, 200, 800)
        );
      default:
        return true;
    }
  };

  // Keyboard support: Enter continues, but only when the step is valid.
  const enterRef = useRef(() => {});
  enterRef.current = () => {
    if (loading || completingRef.current || !canGoNext()) return;
    if (isLastStep) void handleComplete();
    else handleNext();
  };
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.shiftKey || e.repeat || e.isComposing) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("a, textarea, select, [contenteditable='true'], [data-no-enter]")) return;
      e.preventDefault();
      enterRef.current();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const renderStep = () => {
    const props = { data, updateData, onNext: handleNext, onBack: handleBack };
    switch (stepId) {
      case "role":
        return <RoleSelection data={data} updateData={updateData} onNext={handleNext} />;
      case "school":
        return <ProvinceCitySelector {...props} />;
      case "graduation":
        return <GraduationYear {...props} />;
      case "childGraduation":
        return <ChildGraduationYear {...props} />;
      case "studentsTutored":
        return <StudentsTutored {...props} />;
      case "schoolSatStudents":
        return <SchoolSatStudents {...props} />;
      case "dates":
        return <SatTestDates {...props} />;
      case "bestSection":
        return <BestSatScoreSection {...props} />;
      case "bestTotal":
        return <BestSatScoreTotal {...props} />;
      case "domains":
        return <DomainPerformance {...props} />;
      case "goal":
        return <GoalScore {...props} />;
      case "heard":
        return <HowDidYouHear {...props} onNext={handleComplete} />;
    }
  };

  return (
    <div className="mp flex min-h-dvh flex-col bg-white font-sans antialiased">
      <header className="px-4 pt-[env(safe-area-inset-top)] sm:px-8">
        <div className="mx-auto flex h-16 w-full max-w-[1024px] items-center justify-between">
          <img src="/morin.svg" alt="Mori Prep" className="h-6 w-auto" />
          {!loading && (
            <p className="text-[14px] font-medium tabular-nums text-[var(--mp-muted)]">
              Step {currentStep + 1} of {totalSteps}
            </p>
          )}
        </div>
      </header>
      <div
        role="progressbar"
        aria-label="Setup"
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-valuenow={currentStep + 1}
        aria-valuetext={`Step ${currentStep + 1} of ${totalSteps}`}
        className="h-0.5 bg-[var(--mp-line)]"
      >
        <div
          className="h-full origin-left bg-[var(--mp-ink)] transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transform: `scaleX(${loading ? 0 : (currentStep + 1) / totalSteps})` }}
        />
      </div>

      <div className="mx-auto flex w-full max-w-[1088px] flex-1 flex-col px-4 pt-10 sm:px-8 min-[56.25rem]:pt-24">
        <div className="flex flex-1 items-start justify-center min-[56.25rem]:flex-none">
          <div className="mp-split w-full max-w-2xl pb-8 min-[56.25rem]:max-w-none">
            {loading ? (
              <div className="flex justify-center py-24 text-neutral-400">
                <Spinner label="Loading…" className="h-6 w-6" />
              </div>
            ) : (
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                <motion.div
                  key={currentStep}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                >
                  {renderStep()}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>

        {!loading && (
          // Pinned on small screens, so Continue is always in reach
          <div className="sticky bottom-0 z-10 -mx-4 bg-white/90 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:-mx-8 sm:px-8 min-[56.25rem]:static min-[56.25rem]:ml-[47%] min-[56.25rem]:mr-0 min-[56.25rem]:px-0 min-[56.25rem]:pb-24">
            {saveError && (
              <p role="alert" className="mb-3 text-[14.5px] font-medium text-[#b42318]">
                {saveError}
              </p>
            )}
            <div className="mx-auto flex max-w-2xl gap-2.5 min-[56.25rem]:mx-0">
              {canGoBack() && (
                <button
                  type="button"
                  data-no-enter
                  onClick={handleBack}
                  className="mp-btn mp-btn--soft mp-press !h-12 px-6"
                >
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={isLastStep ? handleComplete : handleNext}
                disabled={!canGoNext() || completing}
                className="mp-btn mp-btn--ink mp-btn--lg mp-press min-[56.25rem]:w-auto min-[56.25rem]:min-w-[140px]"
              >
                {completing ? <Spinner label="Saving…" /> : isLastStep ? "Finish" : "Continue"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
