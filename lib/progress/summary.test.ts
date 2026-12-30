import { renderWeeklyEmail } from "@/lib/email-templates";
import { describe, expect, it } from "vitest";
import { firstName, summarizeWeek } from "./summary";

// Thursday 31 December 2026, 10:00 in Ulaanbaatar (UTC+8).
const now = new Date("2026-12-31T02:00:00Z");
const ago = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
const many = (n: number, days: number, isCorrect: boolean, domain = "Algebra") =>
  Array.from({ length: n }, () => ({ domain, isCorrect, timestamp: ago(days) }));

describe("summarizeWeek", () => {
  it("counts this week, last week, accuracy and streak", () => {
    const week = summarizeWeek(
      [...many(3, 0, true), ...many(1, 1, false), ...many(2, 2, true), ...many(4, 8, true)],
      ["2027-01-10"],
      now,
    );
    expect(week).toMatchObject({ answered: 6, answeredBefore: 4, accuracy: 83, activeDays: 3, streak: 3, daysToTest: 10 });
    expect(week.days.map((d) => d.count)).toEqual([0, 0, 0, 0, 2, 1, 3]);
    expect(week.days.at(-1)?.key).toBe("2026-12-31");
  });

  it("uses the calendar day in Ulaanbaatar", () => {
    // 17:00 UTC on the 30th is already 01:00 on the 31st there.
    const week = summarizeWeek([{ isCorrect: true, timestamp: "2026-12-30T17:00:00Z" }], null, now);
    expect(week.days.at(-1)?.count).toBe(1);
  });

  it("keeps a streak alive before today's first answer", () => {
    expect(summarizeWeek([...many(1, 1, true), ...many(1, 2, true)], null, now).streak).toBe(2);
  });

  it("names a weakest topic only with enough answers", () => {
    expect(summarizeWeek(many(4, 1, false), null, now).weakest).toBeNull();
    expect(
      summarizeWeek([...many(5, 1, true), ...many(5, 1, false, "Boundaries")], null, now).weakest,
    ).toEqual({ domain: "Boundaries", accuracy: 0 });
  });

  it("copes with nothing, past tests and bad dates", () => {
    expect(summarizeWeek([{ timestamp: "nonsense" }], ["2020-01-01", "x"], now)).toMatchObject({
      answered: 0,
      accuracy: null,
      streak: 0,
      daysToTest: null,
    });
  });
});

describe("weekly email", () => {
  it("shows the numbers, escapes the name and can be stopped", () => {
    const mail = renderWeeklyEmail({
      name: "<b>Bat",
      week: summarizeWeek(many(1, 0, true), null, now),
      unsubscribe: "https://www.moriprep.xyz/api/email/unsubscribe?token=abc",
    });
    expect(mail.subject).toBe("Your week: 1 question");
    expect(mail.html).toContain("&lt;b&gt;Bat");
    expect(mail.html).not.toContain("<b>Bat");
    expect(mail.html).toContain("unsubscribe?token=abc");
    expect(mail.text).toContain("unsubscribe?token=abc");
  });
  it("greets by first name only", () => {
    expect(firstName("  Bat Erdene ")).toBe("Bat");
    expect(firstName("")).toBeNull();
    expect(firstName(4)).toBeNull();
  });
});
