import { handleAuthError, verifyAuthToken } from "@/lib/auth-verification";
import {
  arrayUnion,
  collection,
  createDoc,
  db,
  doc,
  getDoc,
  getDocs,
  increment,
  isSafeIdSegment,
  query,
  updateDoc,
  where,
} from "@/lib/firebase-server";
import { getBankQuestion, gradeAnswer } from "@/lib/question-bank";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

// Generous for real practice (one answer every 2 s), tight for scripts.
const PROGRESS_LIMIT_PER_MINUTE = 30;

// Longest a single answer can plausibly count for (2 hours, in ms).
const MAX_TIME_SPENT_MS = 2 * 60 * 60 * 1000;

function clampTimeSpent(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), MAX_TIME_SPENT_MS) : 0;
}

function shortString(value: unknown): string | null {
  return typeof value === "string" && value.trim()
    ? value.trim().slice(0, 120)
    : null;
}

export async function POST(request: NextRequest) {
  try {
    // Verify Firebase Admin is configured
    if (!db) {
      return NextResponse.json(
        { error: "Firebase not initialized" },
        { status: 500 },
      );
    }

    // Authenticate the request
    const authenticatedUserId = await verifyAuthToken(request);

    const limited = rateLimit(
      `progress:${authenticatedUserId}`,
      PROGRESS_LIMIT_PER_MINUTE,
      60_000,
    );
    if (!limited.ok) {
      return NextResponse.json(
        { error: "Too many answers in a short time. Slow down a little." },
        { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
      );
    }

    // Parse request body
    const body = await request.json();
    const { questionId, answer, isCorrect, timeSpent, question } = body;

    // Validate required fields
    if (!isSafeIdSegment(questionId) || answer === undefined) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // Sanitize and validate data
    const sanitizedAnswer = String(answer).trim().slice(0, 500);
    const sanitizedTimeSpent = clampTimeSpent(timeSpent);

    // Grade on the server. The client's isCorrect is only used for a
    // question the server doesn't know, and such answers never count
    // toward the leaderboard.
    const known = getBankQuestion(questionId);
    if (!known && isCorrect === undefined) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }
    const gradedCorrect = known
      ? gradeAnswer(known, sanitizedAnswer)
      : Boolean(isCorrect);

    const domain = known?.domain ?? shortString(question?.domain);
    const skill = known?.skill ?? shortString(question?.skill);

    const now = new Date();
    const newAttempt = {
      answer: sanitizedAnswer,
      isCorrect: gradedCorrect,
      timeSpent: sanitizedTimeSpent,
      attemptedAt: now,
    };

    // Create progress document with server-controlled userId
    const progressRef = doc(
      db,
      "userProgress",
      `${authenticatedUserId}_${questionId}`,
    );

    const baseData: Record<string, unknown> = {
      userId: authenticatedUserId, // Server-enforced ownership
      questionId,
      attempts: [newAttempt],
      lastAttemptedAt: now.toISOString(),
    };
    if (domain) baseData.domain = domain;
    if (skill) baseData.skill = skill;
    if (known?.difficulty) baseData.difficulty = known.difficulty;

    // create() fails if the doc exists, so two simultaneous first answers
    // can't both be counted as first.
    const isFirstAttempt = await createDoc(progressRef, baseData);

    if (!isFirstAttempt) {
      const existing = await getDoc(progressRef);
      const existingData = existing.exists() ? existing.data() : {};
      const update: Record<string, unknown> = {
        attempts: arrayUnion(newAttempt),
        lastAttemptedAt: now.toISOString(),
      };
      if (!existingData.domain && domain) update.domain = domain;
      if (!existingData.skill && skill) update.skill = skill;
      if (!existingData.difficulty && known?.difficulty) {
        update.difficulty = known.difficulty;
      }
      await updateDoc(progressRef, update);
    }

    // Leaderboard totals: one point per question answered correctly the
    // first time, graded by the server. Retrying a question you already know
    // no longer adds points.
    if (isFirstAttempt && known) {
      await recordFirstAnswer(
        authenticatedUserId,
        gradedCorrect,
        sanitizedTimeSpent,
      );
    }

    return NextResponse.json({
      success: true,
      isCorrect: gradedCorrect,
      isFirstAttempt,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return handleAuthError(error);
    }
    console.error("Error saving user progress:", error);
    return NextResponse.json(
      { error: "Failed to save progress" },
      { status: 500 },
    );
  }
}

async function recordFirstAnswer(
  userId: string,
  isCorrect: boolean,
  timeSpent: number,
) {
  if (!db) return;
  const statsRef = doc(db, "userStats", userId);
  const created = await createDoc(statsRef, {
    userId,
    totalQuestions: 1,
    totalAttempts: 1,
    correctAnswers: isCorrect ? 1 : 0,
    averageTime: timeSpent,
    weakDomains: [],
    strongDomains: [],
    lastUpdated: new Date().toISOString(),
  });
  if (created) return;

  const snap = await getDoc(statsRef);
  const stats = snap.exists() ? snap.data() : {};
  const previousTotal = Number(stats.totalQuestions) || 0;
  const previousAverage = Number(stats.averageTime) || 0;
  await updateDoc(statsRef, {
    totalQuestions: increment(1),
    totalAttempts: increment(1),
    correctAnswers: increment(isCorrect ? 1 : 0),
    averageTime:
      (previousAverage * previousTotal + timeSpent) / (previousTotal + 1),
    lastUpdated: new Date().toISOString(),
  });
}

export async function GET(request: NextRequest) {
  try {
    // Verify Firebase Admin is configured
    if (!db) {
      return NextResponse.json(
        { error: "Firebase not initialized" },
        { status: 500 },
      );
    }

    // Authenticate the request
    const authenticatedUserId = await verifyAuthToken(request);

    // Query only the authenticated user's progress
    const q = query(
      collection(db, "userProgress"),
      where("userId", "==", authenticatedUserId),
    );
    const querySnapshot = await getDocs(q);
    const userProgress = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return NextResponse.json(userProgress);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return handleAuthError(error);
    }
    console.error("Error fetching user progress:", error);
    return NextResponse.json(
      { error: "Failed to fetch progress" },
      { status: 500 },
    );
  }
}
