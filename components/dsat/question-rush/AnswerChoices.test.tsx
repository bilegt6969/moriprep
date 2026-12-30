// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SETTLE_MS } from "./AnswerAction";
import AnswerChoices from "./AnswerChoices";

const NONE = new Set<string>();
const base = {
  choices: { A: "one", B: "two" },
  correctAnswer: "B",
  selectedAnswer: "",
  highlightedAnswer: "B",
  eliminatedChoices: NONE,
  wrongAnswers: NONE,
  showExplanation: false,
  isCrossOutMode: false,
  onAnswerHighlight: () => {},
  onAnswerSubmit: () => {},
};
const button = (name: string) => screen.queryByRole("button", { name });

describe("AnswerChoices button", () => {
  let now = 1000;
  beforeEach(() => {
    now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("turns Check into Next, and a double-click does not skip ahead", () => {
    const onNext = vi.fn();
    const { rerender } = render(<AnswerChoices {...base} onNext={onNext} />);
    const check = button("Check");
    expect(check).not.toBeNull();

    rerender(<AnswerChoices {...base} selectedAnswer="B" onNext={onNext} />);
    const next = button("Next")!;
    expect(next).toBe(check); // the same button, not a new one
    fireEvent.click(next);
    expect(onNext).not.toHaveBeenCalled();

    now += SETTLE_MS;
    fireEvent.click(next);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("offers Explain, not Next, after a miss that can be retried", () => {
    render(
      <AnswerChoices {...base} selectedAnswer="A" highlightedAnswer="A" wrongAnswers={new Set("A")} onNext={() => {}} />,
    );
    expect(button("Explain")).not.toBeNull();
    expect(button("Next")).toBeNull();
  });

  it("moves on after a miss when the answer is final", () => {
    render(<AnswerChoices {...base} selectedAnswer="A" highlightedAnswer="" lockOnAnswer onNext={() => {}} nextLabel="See results" />);
    expect(button("See results")).not.toBeNull();
  });

  it("shows no Next on the last question", () => {
    render(<AnswerChoices {...base} selectedAnswer="B" />);
    expect(button("Next")).toBeNull();
    expect(button("Check")).toBeNull();
  });
});
