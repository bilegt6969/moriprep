"use client";

import { useEffect, useRef, type MouseEvent } from "react";

const TONE = {
  check: "border-sky-600 bg-sky-500 hover:bg-sky-600",
  right: "border-green-700 bg-green-700 hover:border-green-800 hover:bg-green-800",
  dark: "border-black bg-black hover:border-gray-800 hover:bg-gray-800",
} as const;

/** How long a fresh label ignores presses, so a double-click on "Check"
 *  can't also press the "Next" that takes its place. */
export const SETTLE_MS = 400;

/**
 * The one button inside an answer. It stays put and changes from "Check" to
 * "Next" (or "Explain"), so the next step is always under the same finger.
 * Every label it can show takes part in its size, so the answer never reflows.
 */
export function AnswerAction({
  label,
  labels,
  tone,
  onAction,
}: {
  label: string;
  /** Every label this button can turn into, including the current one. */
  labels: string[];
  tone: keyof typeof TONE;
  onAction: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const shown = useRef(label);
  const changedAt = useRef(-Infinity);
  useEffect(() => {
    if (shown.current === label) return;
    shown.current = label;
    changedAt.current = performance.now();
  }, [label]);

  return (
    <button
      type="button"
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        if (performance.now() - changedAt.current < SETTLE_MS) return;
        onAction(event);
      }}
      // Holding Enter must not run through the steps.
      onKeyDown={(event) => event.repeat && event.preventDefault()}
      className={`ml-2 grid shrink-0 place-items-center overflow-hidden rounded-full border-2 px-4 py-2 text-sm font-semibold text-white outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 ${TONE[tone]}`}
    >
      {[...new Set(labels)].map((text) => (
        <span
          key={text}
          aria-hidden="true"
          className={`col-start-1 row-start-1 whitespace-nowrap transition duration-300 ease-out motion-reduce:transition-none ${
            text === label
              ? "translate-y-0 opacity-100 blur-none"
              : text === "Check"
                ? "-translate-y-3 opacity-0 blur-[3px]"
                : "translate-y-3 opacity-0 blur-[3px]"
          }`}
        >
          {text}
        </span>
      ))}
    </button>
  );
}
