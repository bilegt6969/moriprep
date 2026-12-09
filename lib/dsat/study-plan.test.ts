import { describe, expect, it } from "vitest";
import {
  allPlanSkills,
  buildStudyPlan,
  daysUntil,
  phaseFor,
  rankWeakest,
  skillPracticeHref,
  type SkillStat,
} from "./study-plan";

const NOW = new Date(2026, 11, 10, 9); // Thu 10 Dec 2026
const stat = (skill: string, answered: number, accuracy: number | null, section: SkillStat["section"] = "rw"): SkillStat => ({
  section,
  domain: section === "rw" ? "Craft and Structure" : "Algebra",
  skill,
  answered,
  accuracy,
});

describe("study plan", () => {
  it("counts days and picks a phase", () => {
    expect(daysUntil(new Date(2026, 11, 17), NOW)).toBe(7);
    expect(phaseFor(null)).toBe("open");
    expect(phaseFor(5)).toBe("final");
    expect(phaseFor(15)).toBe("sharpen");
    expect(phaseFor(45)).toBe("strengthen");
    expect(phaseFor(120)).toBe("build");
  });

  it("ranks low accuracy and untried skills above strong ones", () => {
    const ranked = rankWeakest([
      stat("Strong", 20, 0.95),
      stat("Weak", 20, 0.3),
      stat("Untried", 0, null),
    ]);
    expect(ranked.map((s) => s.skill)).toEqual(["Weak", "Untried", "Strong"]);
  });

  it("covers every official skill", () => {
    const skills = allPlanSkills();
    expect(skills.some((s) => s.section === "rw")).toBe(true);
    expect(skills.some((s) => s.section === "math")).toBe(true);
  });

  it("schedules a Saturday practice test while the exam is a week+ away", () => {
    const plan = buildStudyPlan({
      examDate: new Date(2026, 11, 21), // Monday, 11 days out
      skills: [stat("A", 5, 0.4), stat("B", 5, 0.6, "math")],
      now: NOW,
    });
    expect(plan.phase).toBe("sharpen");
    expect(plan.week.map((d) => d.kind)).toEqual([
      "practice", "practice", "test", "practice", "practice", "practice", "practice",
    ]);
    expect(plan.week[0].focus.length).toBeGreaterThan(0);
  });

  it("goes light right before the exam and rests on exam day", () => {
    const plan = buildStudyPlan({
      examDate: new Date(2026, 11, 14), // Monday, 4 days out
      skills: [stat("A", 5, 0.4), stat("B", 5, 0.6, "math")],
      now: NOW,
    });
    expect(plan.phase).toBe("final");
    // No full test 2 days out (Saturday); light review the day before.
    expect(plan.week.map((d) => d.kind)).toEqual([
      "practice", "practice", "practice", "practice", "rest",
    ]);
    expect(plan.week[3].questions).toBe(10);
  });

  it("uses the learner's daily goal without an exam date", () => {
    const plan = buildStudyPlan({ examDate: null, skills: [], dailyGoal: 35, now: NOW });
    expect(plan.dailyQuestions).toBe(35);
    expect(plan.week).toHaveLength(7);
  });

  it("links to filtered practice", () => {
    expect(skillPracticeHref(stat("Words in Context", 0, null))).toBe(
      "/question-rush/rw?domains=Craft+and+Structure&skills=Words+in+Context",
    );
  });
});
