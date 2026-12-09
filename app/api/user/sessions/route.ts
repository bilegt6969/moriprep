import { handleAuthError, verifyAuthToken } from "@/lib/auth-verification";
import {
  collection,
  db,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "@/lib/firebase-server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    if (!db) {
      return NextResponse.json(
        { error: "Firebase not initialized" },
        { status: 500 },
      );
    }

    const authenticatedUserId = await verifyAuthToken(request);
    const body = await request.json();
    const { startTime, endTime, duration, questionsAttempted, domainsStudied } = body;

    const durationNum = Number(duration);
    if (
      !startTime ||
      !endTime ||
      !Number.isFinite(durationNum) ||
      durationNum <= 0 ||
      Number.isNaN(new Date(startTime).getTime()) ||
      Number.isNaN(new Date(endTime).getTime())
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const sessionRef = doc(
      db,
      "userSessions",
      `${authenticatedUserId}_${Date.now()}`,
    );

    await setDoc(sessionRef, {
      userId: authenticatedUserId,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      duration: Math.min(durationNum, 24 * 60 * 60 * 1000),
      questionsAttempted: Number(questionsAttempted) || 0,
      domainsStudied: Array.isArray(domainsStudied)
        ? domainsStudied.slice(0, 20).map((d) => String(d).slice(0, 120))
        : [],
      createdAt: new Date(),
    });

    // Update user's total study time and sessions count
    const userRef = doc(db, "users", authenticatedUserId);
    const userDoc = await getDoc(userRef);

    if (userDoc.exists()) {
      const userData = userDoc.data();
      await updateDoc(userRef, {
        totalStudyTime:
          (userData.totalStudyTime || 0) +
          Math.min(durationNum, 24 * 60 * 60 * 1000),
        sessionsCompleted: (userData.sessionsCompleted || 0) + 1,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return handleAuthError(error);
    }
    console.error("Error saving session:", error);
    return NextResponse.json(
      { error: "Failed to save session" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    if (!db) {
      return NextResponse.json(
        { error: "Firebase not initialized" },
        { status: 500 },
      );
    }

    const authenticatedUserId = await verifyAuthToken(request);
    
    const q = query(
      collection(db, "userSessions"),
      where("userId", "==", authenticatedUserId),
    );
    const querySnapshot = await getDocs(q);
    const sessions = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return NextResponse.json(sessions);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return handleAuthError(error);
    }
    console.error("Error fetching sessions:", error);
    return NextResponse.json(
      { error: "Failed to fetch sessions" },
      { status: 500 },
    );
  }
}
