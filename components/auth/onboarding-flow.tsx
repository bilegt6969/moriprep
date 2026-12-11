"use client";

import { auth, db } from "@/lib/firebase";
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
    x: direction > 0 ? 100 : -100,
    opacity: 0,
    scale: 0.95,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.4,
      ease: customEase,
    },
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 100 : -100,
    opacity: 0,
    scale: 0.95,
    transition: {
      duration: 0.3,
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
    <div className="min-h-dvh bg-white flex flex-col">
      {/* Progress Header */}
      {!loading && (
        <div className="w-full border-b border-neutral-100 px-6 py-4">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-neutral-600">
                {currentStep + 1} of {totalSteps}
              </span>
              <img
                src="/morin.svg"
                alt="Sainto Logo"
                className="h-6 w-auto opacity-80"
              />
            </div>
            <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${((currentStep + 1) / totalSteps) * 100}%`,
                }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="h-full bg-neutral-900 rounded-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col px-6 pt-8">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-2xl">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <svg
                  className="h-6 w-6 animate-spin text-neutral-400"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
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

        {/* Navigation Buttons - Fixed at bottom */}
        {!loading && (
          // Pinned to the bottom so Next is always in reach on a phone
          <div className="sticky bottom-0 z-10 -mx-6 mt-8 border-t border-neutral-100 bg-white/90 px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:border-t-0 sm:bg-white sm:pb-6">
          <div className="max-w-2xl mx-auto w-full flex flex-wrap items-center justify-end gap-3">
            {saveError && (
              <p role="alert" className="mr-auto text-sm text-red-600">
                {saveError}
              </p>
            )}
            <button
              type="button"
              data-no-enter
              onClick={handleBack}
              disabled={!canGoBack()}
              className="px-6 py-2.5 rounded-full border border-neutral-200 text-neutral-700 font-medium transition-all hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            >
              Back
            </button>
            <button
              type="button"
              onClick={isLastStep ? handleComplete : handleNext}
              disabled={!canGoNext() || completing}
              className="px-6 py-2.5 rounded-full bg-neutral-900 text-white font-medium transition-all hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-neutral-900 flex items-center gap-2"
            >
              {completing ? (
                <>
                  <svg
                    className="h-4 w-4 animate-spin text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Saving...
                </>
              ) : isLastStep ? (
                "Complete"
              ) : (
                "Next"
              )}
            </button>
          </div>
          </div>
        )}
      </div>
    </div>
  );
}
