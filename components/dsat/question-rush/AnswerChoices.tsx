"use client";

import { Check, X } from "lucide-react";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import { useId } from "react";
import { AnswerAction } from "./AnswerAction";

type AnswerChoicesProps = {
  choices: Record<string, string>;
  correctAnswer: string;
  selectedAnswer: string;
  highlightedAnswer: string;
  eliminatedChoices: ReadonlySet<string>;
  wrongAnswers: ReadonlySet<string>;
  showExplanation: boolean;
  isCrossOutMode: boolean;
  lockOnAnswer?: boolean;
  revealCorrectAnswer?: boolean;
  onAnswerHighlight: (answer: string) => void;
  onAnswerSubmit: () => void;
  onShowExplanation?: () => void;
  /** Moves on. Leave out when there is nowhere to go. */
  onNext?: () => void;
  nextLabel?: string;
  onToggleElimination?: (event: MouseEvent, key: string) => void;
  renderChoice?: (key: string, value: string) => ReactNode;
  renderChoiceAsBlock?: boolean;
};

export default function AnswerChoices({
  choices,
  correctAnswer,
  selectedAnswer,
  highlightedAnswer,
  eliminatedChoices,
  wrongAnswers,
  showExplanation,
  isCrossOutMode,
  lockOnAnswer = false,
  revealCorrectAnswer = false,
  onAnswerHighlight,
  onAnswerSubmit,
  onShowExplanation,
  onNext,
  nextLabel = "Next",
  onToggleElimination,
  renderChoice,
  renderChoiceAsBlock = false,
}: AnswerChoicesProps) {
  const idPrefix = useId();

  // Arrow keys move between choices, like a radio group. Enter and Space
  // choose; they stop here so a page-level Enter shortcut can't also fire.
  const handleChoiceKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    key: string,
    isLocked: boolean,
  ) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      if (!isLocked) onAnswerHighlight(key);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      const radios = Array.from(
        event.currentTarget.parentElement?.querySelectorAll<HTMLElement>(
          '[role="radio"]',
        ) ?? [],
      );
      const index = radios.indexOf(event.currentTarget);
      const next =
        radios[
          (index + (event.key === "ArrowDown" ? 1 : -1) + radios.length) %
            radios.length
        ];
      next?.focus();
    }
  };

  return (
    <div className="space-y-3" role="radiogroup" aria-label="Answer choices">
      {Object.entries(choices).map(([key, value]) => {
        const isSelected = selectedAnswer === key;
        const isHighlighted = highlightedAnswer === key;
        const isEliminated = eliminatedChoices.has(key);
        const isCorrect = key === correctAnswer;
        const hasAnswered = !!selectedAnswer;
        const isLocked = lockOnAnswer
          ? hasAnswered
          : hasAnswered && selectedAnswer === correctAnswer;
        const isWrongSelected = hasAnswered && isSelected && !isCorrect;
        const isRightAnswerShown = hasAnswered && isSelected && isCorrect;
        const isPreviouslyWrong = wrongAnswers.has(key);

        let borderClass = "border-gray-400";
        let bgClass = "bg-white dark:bg-gray-800";
        const textClass = isEliminated
          ? "text-gray-400 dark:text-gray-500 line-through"
          : "text-[#1C1C1E] dark:text-gray-100";

        if (isPreviouslyWrong) {
          borderClass = "border-red-600";
          bgClass = "bg-red-50";
        } else if (hasAnswered) {
          if ((revealCorrectAnswer && isCorrect) || (isSelected && isCorrect)) {
            borderClass = "border-green-600";
            bgClass = "bg-green-50";
          } else if (isSelected && !isCorrect) {
            borderClass = "border-red-600";
            bgClass = "bg-red-50";
          }
        } else if (isHighlighted) {
          borderClass = "border-sky-500";
          bgClass = "bg-white dark:bg-gray-800";
        } else if (!isEliminated) {
          borderClass = "border-gray-600 hover:border-gray-900";
        } else {
          borderClass = "border-gray-300 bg-gray-50/40";
        }

        // One button per answer: Check, then Next, or Explain after a miss.
        const action =
          hasAnswered && isSelected && (isCorrect || lockOnAnswer)
            ? onNext && {
                label: nextLabel,
                tone: isCorrect ? ("right" as const) : ("dark" as const),
                run: onNext,
                isNext: true,
              }
            : isWrongSelected
              ? {
                  label: "Explain",
                  tone: "dark" as const,
                  run: () => onShowExplanation?.(),
                  isNext: false,
                }
              : isHighlighted &&
                !isLocked &&
                !showExplanation &&
                !isPreviouslyWrong && {
                  label: "Check",
                  tone: "check" as const,
                  run: onAnswerSubmit,
                  isNext: false,
                };

        return (
          <div
            key={key}
            role="radio"
            aria-checked={isHighlighted || isSelected}
            aria-disabled={isLocked || undefined}
            aria-labelledby={`${idPrefix}-${key}-letter ${idPrefix}-${key}-text`}
            tabIndex={0}
            onClick={() => !isLocked && onAnswerHighlight(key)}
            onKeyDown={(event) => handleChoiceKeyDown(event, key, isLocked)}
            className={`group relative flex min-w-0 items-center gap-3 rounded-lg border-2 px-4 py-3 outline-none transition-all focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 ${borderClass} ${bgClass} ${isLocked ? "cursor-default" : "cursor-pointer"}`}
          >
            <span id={`${idPrefix}-${key}-letter`} className="sr-only">
              {`Choice ${key}${isEliminated ? ", crossed out" : ""}${isWrongSelected || isPreviouslyWrong ? ", incorrect" : ""}${isRightAnswerShown || (revealCorrectAnswer && isCorrect && hasAnswered) ? ", correct" : ""}`}
            </span>
            <div
              aria-hidden="true"
              className={`flex size-7 shrink-0 items-center justify-center rounded-full font-sans text-sm font-bold transition-colors ${
                isRightAnswerShown || (revealCorrectAnswer && isCorrect)
                  ? "bg-green-600 text-white"
                  : isWrongSelected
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
              {isRightAnswerShown || (revealCorrectAnswer && isCorrect) ? (
                <Check size={16} strokeWidth={3} />
              ) : isWrongSelected ? (
                <X size={16} strokeWidth={3} />
              ) : (
                key
              )}
            </div>

            {renderChoiceAsBlock ? (
              <div
                id={`${idPrefix}-${key}-text`}
                className={`flex min-w-0 flex-1 font-serif text-[17px] leading-relaxed sm:text-[19px] ${textClass}`}
              >
                {renderChoice ? renderChoice(key, value) : value}
              </div>
            ) : (
              <span
                id={`${idPrefix}-${key}-text`}
                className={`flex min-w-0 flex-1 font-serif text-[17px] leading-relaxed sm:text-[19px] ${textClass}`}
              >
                {renderChoice ? renderChoice(key, value) : value}
              </span>
            )}

            {action && (
              <AnswerAction
                label={action.label}
                labels={[
                  "Check",
                  ...(lockOnAnswer ? [] : ["Explain"]),
                  ...(onNext ? [nextLabel] : []),
                ]}
                tone={action.tone}
                onAction={(event) => {
                  // Keyboard users land on the new question's answers.
                  if (action.isNext && event.detail === 0) {
                    event.currentTarget
                      .closest('[role="radiogroup"]')
                      ?.querySelector<HTMLElement>('[role="radio"]')
                      ?.focus();
                  }
                  action.run();
                }}
              />
            )}

            {isCrossOutMode && !isLocked && (
              <button
                type="button"
                aria-label={`${isEliminated ? "Restore" : "Cross out"} choice ${key}`}
                aria-pressed={isEliminated}
                onClick={(event) => onToggleElimination?.(event, key)}
                className="relative ml-2 flex size-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-gray-100"
              >
                <div
                  className={`relative flex size-6 items-center justify-center rounded-full border-2 font-sans text-[11px] font-bold ${isEliminated ? "border-gray-400 text-gray-400" : "border-gray-500 text-gray-600 group-hover:border-gray-800 group-hover:text-gray-800"}`}
                >
                  {key}
                  <div className="absolute h-[1.5px] w-full rotate-[-45deg] bg-current" />
                </div>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
