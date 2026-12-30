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

interface SchoolSatStudentsProps {
  data: OnboardingData;
  updateData: (newData: Partial<OnboardingData>) => void;
  onNext: () => void;
  onBack: () => void;
}

const options = [
  "1–10 students",
  "11–25 students",
  "26–50 students",
  "51–100 students",
  "101–250 students",
  "250+ students",
  "I don't know",
];

export function SchoolSatStudents({
  data,
  updateData,
  onNext,
  onBack,
}: SchoolSatStudentsProps) {
  const handleSelect = (option: string) => {
    updateData({ schoolSatStudents: option });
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
        How many students are taking the SAT at your school?
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
        {options.map((option) => (
          <button
            key={option}
            onClick={() => handleSelect(option)}
            type="button"
            aria-pressed={!!(data.schoolSatStudents === option)}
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
