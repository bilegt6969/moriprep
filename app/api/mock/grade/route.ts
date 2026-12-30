import { verifyAuthToken } from "@/lib/auth-verification";
import { createDoc, db, doc, isSafeIdSegment } from "@/lib/firebase-server";
import { cleanAnswers, getMockTest, gradeMock } from "@/lib/mock/tests";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

const clientIp = (request: NextRequest) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

/**
 * POST /api/mock/grade  { testId, answers, attemptId }
 *
 * Marks a mock test. Works without an account; when the visitor is signed in
 * the score is saved too. `attemptId` makes saving the same attempt twice
 * harmless (a guest's result is sent again after they sign up).
 */
export async function POST(request: NextRequest) {
  // Whole classrooms share one address, so this is generous.
  const limited = rateLimit(`mock:${clientIp(request)}`, 120, 10 * 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many tries in a short time. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
    );
  }

  const body = await request.json().catch(() => null);
  const test = getMockTest(body?.testId);
  if (!test) return NextResponse.json({ error: "Unknown test" }, { status: 400 });

  const result = gradeMock(test, cleanAnswers(test, body.answers));

  let saved = false;
  if (request.headers.get("authorization") && db && isSafeIdSegment(body.attemptId)) {
    try {
      const uid = await verifyAuthToken(request);
      await createDoc(doc(db, "mockResults", `${uid}_${body.attemptId}`), {
        userId: uid,
        testId: test.id,
        score: result.score,
        total: result.total,
        groups: result.groups,
        createdAt: new Date().toISOString(),
      });
      // createDoc is false when this attempt is already stored: still saved.
      saved = true;
    } catch (error) {
      // The student still gets their marks; the page says it wasn't saved.
      console.error("Error saving mock result:", error);
    }
  }

  return NextResponse.json({ result, saved });
}
