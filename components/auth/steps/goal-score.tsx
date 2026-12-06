"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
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

interface GoalScoreProps {
  data: OnboardingData;
  updateData: (newData: Partial<OnboardingData>) => void;
  onNext: () => void;
  onBack: () => void;
}

const MIN_SCORE = 400;
const MAX_SCORE = 1600;
const DEFAULT_SCORE = 1200;

const isValidScore = (n: number) =>
  Number.isInteger(n) && n >= MIN_SCORE && n <= MAX_SCORE && n % 10 === 0;

export function GoalScore({
  data,
  updateData,
  onNext,
  onBack,
}: GoalScoreProps) {
  const [goalScore, setGoalScore] = useState(
    data.goalScore?.toString() || DEFAULT_SCORE.toString(),
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const valid = isValidScore(Number(goalScore));

  // The box opens showing the default; save it so Next isn't disabled
  // until the student touches something.
  useEffect(() => {
    if (data.goalScore === undefined) updateData({ goalScore: DEFAULT_SCORE });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNext = () => {
    if (!valid) return;
    updateData({ goalScore: Number(goalScore) });
    onNext();
  };

  const handleBarClick = (score: number) => {
    setGoalScore(score.toString());
    updateData({ goalScore: score });
    // Don't auto-advance, let user click Next button
  };

  const handleScoreChange = (newScore: number) => {
    setGoalScore(newScore.toString());
    updateData({ goalScore: newScore });
  };

  // Handle Enter key to advance
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && valid) {
      handleNext();
    }
  };

  // Let the student type freely ("1", "12", "125"…); only a complete,
  // valid score is saved, so Next stays disabled while it's partial.
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 4);
    setGoalScore(value);
    const num = Number(value);
    updateData({ goalScore: value && isValidScore(num) ? num : undefined });
  };

  // On leaving the box, snap a near-miss (1255, 1700) to the closest valid score.
  const handleBlur = () => {
    if (!goalScore) return;
    const num = Number(goalScore);
    if (isValidScore(num)) return;
    const snapped = Math.min(
      MAX_SCORE,
      Math.max(MIN_SCORE, Math.round(num / 10) * 10),
    );
    handleScoreChange(snapped);
  };

  const getBarWidth = (score: number) => {
    // Calculate position for 25 bars evenly distributed
    // 400 is at 0%, 1600 is at 96% (with 4% width each)
    const segmentIndex = (score - MIN_SCORE) / 50;
    return (segmentIndex / 25) * 100;
  };

  const isSelected = (score: number) => {
    const currentScore = parseInt(goalScore) || DEFAULT_SCORE;
    // Find the closest increment to the current score
    const closestScore = scoreIncrements.reduce((prev, curr) => {
      return Math.abs(curr - currentScore) < Math.abs(prev - currentScore)
        ? curr
        : prev;
    });
    return score === closestScore;
  };

  // Generate 50-point increments from 400 to 1600
  const scoreIncrements = Array.from(
    { length: 25 },
    (_, i) => MIN_SCORE + i * 50,
  );

  const numBars = scoreIncrements.length; // 25 bars (400, 450, ..., 1600)

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      animate="visible"
      className="text-center"
    >
      <h1 className="text-4xl md:text-5xl font-medium tracking-tight text-neutral-900 mb-4">
        What's your target SAT score? <span className="text-red-500">*</span>
      </h1>
      <p className="text-neutral-500 mb-12 max-w-lg mx-auto">
        An estimate works great if you're not sure yet. Click a bar to select
        your goal, or type it in below.{" "}
        <span className="text-neutral-400">(400–1600)</span>
      </p>

      {/* Bar Chart */}
      <div className="max-w-2xl mx-auto mb-8">
        <div className="relative h-16 bg-neutral-100 rounded-lg overflow-hidden">
          {/* Score bars - 50-point increments */}
          {scoreIncrements.map((score) => (
            <motion.button
              key={score}
              type="button"
              aria-label={`Set goal to ${score}`}
              aria-pressed={isSelected(score)}
              onClick={() => handleBarClick(score)}
              className={`absolute top-0 bottom-0 transition-colors duration-200 ${
                isSelected(score)
                  ? "bg-neutral-900"
                  : "bg-neutral-200 hover:bg-neutral-300"
              }`}
              style={{
                left: `${getBarWidth(score)}%`,
                width: `${100 / 25}%`,
              }}
            />
          ))}
        </div>

        {/* Min/Max labels */}
        <div className="flex justify-between mt-2 text-xs text-neutral-400 tabular-nums">
          <span>400</span>
          <span>1600</span>
        </div>
      </div>

      {/* Goal Input */}
      <div className="max-w-xs mx-auto mb-12">
        <label
          htmlFor="goal-score"
          className="block text-sm font-medium text-neutral-700 mb-2"
        >
          Your goal
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Lower goal by 10"
            onClick={() => {
              const current = parseInt(goalScore) || DEFAULT_SCORE;
              const newScore = Math.max(MIN_SCORE, current - 10);
              handleScoreChange(newScore);
            }}
            className="w-12 h-12 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 hover:border-neutral-300 transition-colors flex items-center justify-center text-2xl font-medium text-neutral-700"
          >
            -
          </button>
          <input
            id="goal-score"
            ref={inputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            aria-invalid={!!goalScore && !valid}
            aria-describedby="goal-score-hint"
            value={goalScore}
            onChange={handleInputChange}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="min-w-0 flex-1 px-4 py-3 rounded-xl border border-neutral-200 focus:border-neutral-400 focus:outline-none transition-colors text-center text-2xl font-medium"
          />
          <button
            type="button"
            aria-label="Raise goal by 10"
            onClick={() => {
              const current = parseInt(goalScore) || DEFAULT_SCORE;
              const newScore = Math.min(MAX_SCORE, current + 10);
              handleScoreChange(newScore);
            }}
            className="w-12 h-12 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 hover:border-neutral-300 transition-colors flex items-center justify-center text-2xl font-medium text-neutral-700"
          >
            +
          </button>
        </div>
        <p
          id="goal-score-hint"
          className={`mt-2 text-xs ${goalScore && !valid ? "text-red-600" : "text-neutral-400"}`}
        >
          {goalScore && !valid
            ? "Enter a score from 400 to 1600, in steps of 10."
            : "400 to 1600, in steps of 10."}
        </p>
      </div>
    </motion.div>
  );
}
