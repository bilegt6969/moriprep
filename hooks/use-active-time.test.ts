// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useActiveTime } from "./use-active-time";

describe("useActiveTime", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const setup = () =>
    renderHook(({ running, id }) => useActiveTime(running, id), {
      initialProps: { running: true, id: "q1" },
    });

  it("reports milliseconds", () => {
    const { result } = setup();
    vi.advanceTimersByTime(10_000);
    expect(result.current()).toBe(10_000);
  });

  it("starts again for each question", () => {
    const { result, rerender } = setup();
    vi.advanceTimersByTime(15_000);
    rerender({ running: true, id: "q2" });
    vi.advanceTimersByTime(7_000);
    expect(result.current()).toBe(7_000);
  });

  it("leaves out paused time", () => {
    const { result, rerender } = setup();
    vi.advanceTimersByTime(4_000);
    rerender({ running: false, id: "q1" });
    vi.advanceTimersByTime(60_000);
    expect(result.current()).toBe(4_000);
    rerender({ running: true, id: "q1" });
    vi.advanceTimersByTime(3_000);
    expect(result.current()).toBe(7_000);
  });

  it("starts at zero when the question changes as the clock restarts", () => {
    const { result, rerender } = setup();
    vi.advanceTimersByTime(5_000);
    rerender({ running: false, id: "q1" }); // explanation open
    vi.advanceTimersByTime(20_000);
    rerender({ running: true, id: "q2" }); // next question
    vi.advanceTimersByTime(2_000);
    expect(result.current()).toBe(2_000);
  });
});
