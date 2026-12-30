"use client";

import { motion } from "framer-motion";
import { OnboardingData } from "../onboarding-flow";

const customEase = [0.16, 1, 0.3, 1] as const;

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: customEase },
  },
};

interface StudentsTutoredProps {
  data: OnboardingData;
  updateData: (newData: Partial<OnboardingData>) => void;
  onNext: () => void;
  onBack: () => void;
}

const options = [
  "1 student",
  "2–5 students",
  "6–10 students",
  "11–20 students",
  "21–50 students",
  "50+ students",
  "No students yet",
];

export function StudentsTutored({
  data,
  updateData,
  onNext,
  onBack,
}: StudentsTutoredProps) {
  const handleSelect = (option: string) => {
    updateData({ studentsTutored: option });
    // Don't auto-advance, let user click Next button
  };

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="text-center"
    >
      <h1 className="mp-title mb-8">
        How many students do you tutor?
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
        {options.map((option) => (
          <button
            key={option}
            onClick={() => handleSelect(option)}
            type="button"
            aria-pressed={!!(data.studentsTutored === option)}
            className="mp-choice mp-press"
          >
            <span>
              {option}
            </span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}
