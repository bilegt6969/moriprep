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

interface ChildGraduationYearProps {
  data: OnboardingData;
  updateData: (newData: Partial<OnboardingData>) => void;
  onNext: () => void;
  onBack: () => void;
}

const years = [
  "Class of 2026",
  "Class of 2027",
  "Class of 2028",
  "Class of 2029",
  "Class of 2030",
  "Class of 2031",
  "Other",
];

export function ChildGraduationYear({
  data,
  updateData,
  onNext,
  onBack,
}: ChildGraduationYearProps) {
  const handleSelect = (year: string) => {
    updateData({ childGraduationYear: year });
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
        What's your child's graduation year?
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
        {years.map((year) => (
          <button
            key={year}
            onClick={() => handleSelect(year)}
            type="button"
            aria-pressed={!!(data.childGraduationYear === year)}
            className="mp-choice mp-press"
          >
            <span>
              {year}
            </span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}
