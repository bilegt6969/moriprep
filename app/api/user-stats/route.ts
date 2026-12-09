import { handleAuthError, verifyAuthToken } from "@/lib/auth-verification";
import { db, doc, getDoc } from "@/lib/firebase-server";
import { NextRequest, NextResponse } from "next/server";

/**
 * Deprecated. Leaderboard stats are now updated by POST /api/user-progress,
 * which grades the answer on the server and counts each question once. This
 * stays as a harmless no-op so tabs still running an older build don't error.
 */
export async function POST(request: NextRequest) {
  try {
    await verifyAuthToken(request);
    return NextResponse.json({ success: true, deprecated: true });
  } catch (error) {
    return handleAuthError(error);
  }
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

    // Get only the authenticated user's stats
    const docRef = doc(db, "userStats", authenticatedUserId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return NextResponse.json(docSnap.data());
    }

    return NextResponse.json(null);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return handleAuthError(error);
    }
    console.error("Error fetching user stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 },
    );
  }
}
