import { verifyIdToken } from "@/lib/auth/server";
import {
  db,
  doc,
  getDoc,
  setDoc,
} from "@/lib/firebase-server";
import { NextRequest, NextResponse } from "next/server";

const INVALID = Symbol("invalid");

const STRING_FIELDS = new Set([
  "name",
  "school",
  "role",
  "preferredStudyTime",
]);
// SAT totals: 400-1600 in steps of 10.
const SAT_TOTAL_FIELDS = new Set(["bestTotalScore", "goalScore"]);
const NUMBER_FIELDS = new Set([
  "graduationYear",
  "dailyGoal",
  "currentStreak",
  "longestStreak",
  "totalStudyTime",
  "sessionsCompleted",
  "weeklyStudyHours",
  "gpa",
]);

/**
 * Checks one client-supplied profile field. Profiles are shown to other people
 * (the leaderboard shows name and photo), so values are type-checked and
 * bounded instead of being written to Firestore as-is.
 */
function sanitizeProfileValue(field: string, value: unknown): unknown {
  if (value === null) return null;
  if (field === "photoURL") {
    if (typeof value !== "string" || value.length > 2048) return INVALID;
    try {
      return new URL(value).protocol === "https:" ? value : INVALID;
    } catch {
      return INVALID;
    }
  }
  if (STRING_FIELDS.has(field)) {
    return typeof value === "string" ? value.trim().slice(0, 120) : INVALID;
  }
  if (SAT_TOTAL_FIELDS.has(field)) {
    const n =
      typeof value === "number"
        ? value
        : typeof value === "string" && /^\d{3,4}$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    return Number.isInteger(n) && n >= 400 && n <= 1600 && n % 10 === 0
      ? n
      : INVALID;
  }
  if (NUMBER_FIELDS.has(field)) {
    // Some screens send these as strings (e.g. graduationYear "2027"); keep
    // the caller's type and only check that it is a sane number.
    if (typeof value !== "number" && typeof value !== "string") return INVALID;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || n > 1_000_000_000) return INVALID;
    return typeof value === "string" ? value.trim() : value;
  }
  // Remaining fields are lists or small objects (test dates, scores,
  // colleges, interests): bound their size rather than their shape.
  if (Array.isArray(value)) {
    return value.length <= 50 && JSON.stringify(value).length <= 20_000
      ? value
      : INVALID;
  }
  return INVALID;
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
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const idToken = authHeader.substring(7);

    const decodedToken = await verifyIdToken(idToken);
    if (!decodedToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const authenticatedUserId = decodedToken.uid;

    // Get only the authenticated user's profile
    const userDoc = await getDoc(doc(db, "users", authenticatedUserId));

    if (userDoc.exists()) {
      return NextResponse.json(userDoc.data());
    }

    return NextResponse.json(null);
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    // Verify Firebase Admin is configured
    if (!db) {
      return NextResponse.json(
        { error: "Firebase not initialized" },
        { status: 500 },
      );
    }

    // Authenticate the request
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const idToken = authHeader.substring(7);

    const decodedToken = await verifyIdToken(idToken);
    if (!decodedToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const authenticatedUserId = decodedToken.uid;

    // Parse request body
    const body = await request.json();

    // Sanitize and validate data - only allow specific fields
    const allowedFields = [
      "name",
      "photoURL",
      "school",
      "role",
      "graduationYear",
      "bestTotalScore",
      "goalScore",
      "dailyGoal",
      "satTestDates",
      "currentStreak",
      "longestStreak",
      "totalStudyTime",
      "sessionsCompleted",
      "previousScores",
      "preferredStudyTime",
      "weeklyStudyHours",
      "gpa",
      "targetColleges",
      "careerInterests",
    ];

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (body[field] === undefined) continue;
      const value = sanitizeProfileValue(field, body[field]);
      if (value === INVALID) {
        return NextResponse.json(
          { error: `Invalid value for ${field}` },
          { status: 400 },
        );
      }
      updateData[field] = value;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ success: true });
    }

    // Prevent userId overwrite
    if (body.userId !== undefined && body.userId !== authenticatedUserId) {
      return NextResponse.json(
        { error: "Cannot modify userId" },
        { status: 403 },
      );
    }

    // merge: a user who skipped onboarding may not have a profile doc yet,
    // and updateDoc would fail with NOT_FOUND.
    await setDoc(doc(db, "users", authenticatedUserId), updateData, {
      merge: true,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating user profile:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 },
    );
  }
}
