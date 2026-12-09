import { handleAuthError, verifyAuthToken } from "@/lib/auth-verification";
import {
  estimateScore,
  weeklyEstimates,
  type ScoredResponse,
} from "@/lib/dsat/score-estimate";
import { allPlanSkills, type SkillStat } from "@/lib/dsat/study-plan";
import { collection, db, getDocs, query, where } from "@/lib/firebase-server";
import { getBankQuestion } from "@/lib/question-bank";
import { toDate } from "@/lib/streak";
import { NextRequest, NextResponse } from "next/server";

/** Skill names differ slightly between files ("Form, Structure, and Sense"). */
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * GET /api/user/study-insights
 *
 * Score estimate (with a weekly trend) and per-skill results for the
 * signed-in user, computed from their saved answers and the server's
 * question bank (which knows each question's difficulty).
 */
export async function GET(request: NextRequest) {
  try {
    const uid = await verifyAuthToken(request);
    if (!db) {
      return NextResponse.json(
        { error: "Firebase not initialized" },
        { status: 500 },
      );
    }

    const snapshot = await getDocs(
      query(collection(db, "userProgress"), where("userId", "==", uid)),
    );

    const responses: ScoredResponse[] = [];
    const skillIndex = new Map<string, SkillStat & { correct: number }>();
    for (const s of allPlanSkills()) {
      skillIndex.set(`${s.section}:${normalize(s.skill)}`, {
        ...s,
        answered: 0,
        accuracy: null,
        correct: 0,
      });
    }

    for (const d of snapshot.docs) {
      const record = d.data();
      const questionId = record.questionId;
      if (typeof questionId !== "string") continue;
      const attempts = Array.isArray(record.attempts) ? record.attempts : [];
      if (attempts.length === 0) continue;

      // First attempt by time = the honest measurement.
      const first = [...attempts].sort(
        (a: any, b: any) =>
          (toDate(a?.attemptedAt)?.getTime() ?? 0) -
          (toDate(b?.attemptedAt)?.getTime() ?? 0),
      )[0];
      const isCorrect = first?.isCorrect === true;
      const answeredAt =
        toDate(first?.attemptedAt) ?? toDate(record.lastAttemptedAt) ?? new Date(0);

      const bank = getBankQuestion(questionId);
      const section = bank?.section ?? null;
      const skill: string | null = bank?.skill ?? record.skill ?? null;

      if (bank && section) {
        responses.push({
          questionId,
          section,
          difficulty: bank.difficulty,
          isSpr: bank.isSpr,
          isCorrect,
          answeredAt,
        });
      }

      if (skill) {
        const sectionKey =
          section === "Math" ? "math" : section ? "rw" : null;
        const candidates = sectionKey
          ? [`${sectionKey}:${normalize(skill)}`]
          : [`rw:${normalize(skill)}`, `math:${normalize(skill)}`];
        const stat = candidates
          .map((k) => skillIndex.get(k))
          .find(Boolean);
        if (stat) {
          stat.answered += 1;
          if (isCorrect) stat.correct += 1;
        }
      }
    }

    const skills: SkillStat[] = [...skillIndex.values()].map(
      ({ correct, ...s }) => ({
        ...s,
        accuracy: s.answered > 0 ? correct / s.answered : null,
      }),
    );

    return NextResponse.json(
      {
        estimate: estimateScore(responses),
        history: weeklyEstimates(responses, 6),
        skills,
        answered: responses.length,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return handleAuthError(error);
    }
    console.error("Error building study insights:", error);
    return NextResponse.json(
      { error: "Failed to load study insights" },
      { status: 500 },
    );
  }
}
