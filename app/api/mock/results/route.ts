import { handleAuthError, verifyAuthToken } from "@/lib/auth-verification";
import { collection, db, getDocs, query, where } from "@/lib/firebase-server";
import type { SavedMockResult } from "@/lib/mock/types";
import { NextRequest, NextResponse } from "next/server";

/** GET /api/mock/results: the signed-in student's own scores, newest first. */
export async function GET(request: NextRequest) {
  try {
    const uid = await verifyAuthToken(request);
    if (!db) return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    const snap = await getDocs(query(collection(db, "mockResults"), where("userId", "==", uid)));
    const results = snap.docs
      .map((d): SavedMockResult => {
        const r = d.data() as Omit<SavedMockResult, "id">;
        return { id: d.id, testId: r.testId, score: r.score, total: r.total, createdAt: r.createdAt };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return NextResponse.json(results);
  } catch (error) {
    return handleAuthError(error);
  }
}
