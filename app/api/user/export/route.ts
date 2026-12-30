import { handleAuthError, verifyAuthToken } from "@/lib/auth-verification";
import {
  collection,
  db,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "@/lib/firebase-server";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/user/export
 *
 * Everything Mori Prep stores about the signed-in user, as one JSON file.
 * Mirrors the collections that DELETE /api/user/account removes.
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

    const limited = rateLimit(`export:${uid}`, 5, 60 * 60_000);
    if (!limited.ok) {
      return NextResponse.json(
        { error: "Too many exports. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
      );
    }

    const byId = async (name: string, id: string) => {
      const snap = await getDoc(doc(db!, name, id));
      return snap.exists() ? snap.data() : null;
    };
    const byField = async (name: string) => {
      const snap = await getDocs(
        query(collection(db!, name), where("userId", "==", uid)),
      );
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    };

    const [
      profile,
      stats,
      questionStatsRW,
      questionStatsMath,
      answeredQuestions,
      bookmarks,
      progress,
      answers,
      sessions,
      reports,
      mockResults,
      parentLinks,
      emailPreferences,
    ] = await Promise.all([
      byId("users", uid),
      byId("userStats", uid),
      byId("userQuestionStats", uid),
      byId("userQuestionStats", `${uid}-math`),
      byId("userAnsweredQuestions", uid),
      byId("userBookmarks", uid),
      byField("userProgress"),
      byField("userAnswers"),
      byField("userSessions"),
      byField("questionReports"),
      byField("mockResults"),
      byField("parentLinks"),
      byId("emailPreferences", uid),
    ]);

    const body = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        userId: uid,
        profile,
        stats,
        questionStats: { readingAndWriting: questionStatsRW, math: questionStatsMath },
        answeredQuestions,
        bookmarks,
        progress,
        answers,
        sessions,
        questionReports: reports,
        mockResults,
        parentLinks,
        emailPreferences,
      },
      null,
      2,
    );

    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="moriprep-data-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return handleAuthError(error);
    }
    console.error("Error exporting user data:", error);
    return NextResponse.json(
      { error: "Failed to export data" },
      { status: 500 },
    );
  }
}
