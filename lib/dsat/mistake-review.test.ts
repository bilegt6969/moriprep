import { describe, expect, it } from "vitest";
import {
  buildReviewQueue,
  reviewHref,
  reviewItemFor,
  rwReviewSessionHref,
} from "./mistake-review";

const NOW = new Date("2026-12-10T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000);
const at = (d: Date) => ({ seconds: Math.floor(d.getTime() / 1000) });

describe("mistake review", () => {
  it("ignores questions never answered wrong", () => {
    expect(
      reviewItemFor(
        { questionId: "q1", attempts: [{ isCorrect: true, attemptedAt: at(daysAgo(1)) }] },
        NOW,
      ),
    ).toBeNull();
  });

  it("makes a fresh miss due now", () => {
    const item = reviewItemFor(
      { questionId: "q1", domain: "Algebra", attempts: [{ isCorrect: false, attemptedAt: at(daysAgo(2)) }] },
      NOW,
    )!;
    expect(item.status).toBe("due");
    expect(item.streak).toBe(0);
    expect(item.section).toBe("math");
  });

  it("spaces reviews after correct retries and graduates after three", () => {
    const one = reviewItemFor(
      {
        questionId: "q1",
        attempts: [
          { isCorrect: false, attemptedAt: at(daysAgo(3)) },
          { isCorrect: true, attemptedAt: at(daysAgo(0.5)) },
        ],
      },
      NOW,
    )!;
    expect(one.status).toBe("upcoming"); // due 1 day after the retry

    const two = reviewItemFor(
      {
        questionId: "q1",
        attempts: [
          { isCorrect: false, attemptedAt: at(daysAgo(10)) },
          { isCorrect: true, attemptedAt: at(daysAgo(9)) },
          { isCorrect: true, attemptedAt: at(daysAgo(5)) },
        ],
      },
      NOW,
    )!;
    expect(two.status).toBe("due"); // 4-day interval has passed

    const mastered = reviewItemFor(
      {
        questionId: "q1",
        attempts: [
          { isCorrect: false, attemptedAt: at(daysAgo(10)) },
          { isCorrect: true, attemptedAt: at(daysAgo(9)) },
          { isCorrect: true, attemptedAt: at(daysAgo(5)) },
          { isCorrect: true, attemptedAt: at(daysAgo(1)) },
        ],
      },
      NOW,
    )!;
    expect(mastered.status).toBe("mastered");
    expect(mastered.dueAt).toBeNull();
  });

  it("orders attempts by time, not storage order", () => {
    const item = reviewItemFor(
      {
        questionId: "q1",
        attempts: [
          { isCorrect: true, attemptedAt: at(daysAgo(1)) },
          { isCorrect: false, attemptedAt: at(daysAgo(5)) },
        ],
      },
      NOW,
    )!;
    expect(item.streak).toBe(1);
  });

  it("sorts due items by most missed and builds links", () => {
    const queue = buildReviewQueue(
      [
        { questionId: "a", domain: "Craft and Structure", attempts: [{ isCorrect: false, attemptedAt: at(daysAgo(1)) }] },
        {
          questionId: "b",
          domain: "Craft and Structure",
          attempts: [
            { isCorrect: false, attemptedAt: at(daysAgo(3)) },
            { isCorrect: false, attemptedAt: at(daysAgo(2)) },
          ],
        },
      ],
      NOW,
    );
    expect(queue.due.map((i) => i.questionId)).toEqual(["b", "a"]);
    expect(reviewHref(queue.due[0])).toBe("/question-rush/rw?question_id=b");
    expect(rwReviewSessionHref(queue.due)).toBe(
      "/question-rush/rw?priority=b%2Ca&domains=Craft+and+Structure",
    );
  });
});
