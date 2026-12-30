import { getAdminApp, verifyIdToken } from "@/lib/auth/server";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";

/** Keep Firebase's "recent login" protection for an irreversible action. */
const MAX_AUTH_AGE_SECONDS = 10 * 60;

/** Collections keyed by the user's uid (or uid-math). */
const DOCS_BY_UID = [
  "users",
  "userStats",
  "userAnsweredQuestions",
  "userBookmarks",
  "signupNotifications",
  "emailPreferences",
] as const;

/** Collections whose documents carry a `userId` field. */
const DOCS_BY_FIELD = [
  "userProgress",
  "userAnswers",
  "userSessions",
  "questionReports",
  "mockResults",
  "parentLinks",
] as const;

/**
 * DELETE /api/user/account
 *
 * Deletes the signed-in user's data and then their Firebase Auth account.
 * The browser used to delete only the profile document and then the auth
 * user; when the second step failed (requires-recent-login) the account
 * survived with its profile wiped, and progress, stats, sessions and
 * bookmarks were never removed.
 */
export async function DELETE(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const decoded = await verifyIdToken(authHeader.slice(7));
  if (!decoded) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (nowSeconds - decoded.auth_time > MAX_AUTH_AGE_SECONDS) {
    return NextResponse.json(
      { error: "requires-recent-login" },
      { status: 403 },
    );
  }

  const uid = decoded.uid;

  try {
    const app = getAdminApp();
    const firestore = getFirestore(app);
    const writer = firestore.bulkWriter();

    for (const name of DOCS_BY_UID) {
      writer.delete(firestore.collection(name).doc(uid));
    }
    writer.delete(firestore.collection("userQuestionStats").doc(uid));
    writer.delete(firestore.collection("userQuestionStats").doc(`${uid}-math`));

    for (const name of DOCS_BY_FIELD) {
      const snapshot = await firestore
        .collection(name)
        .where("userId", "==", uid)
        .get();
      snapshot.docs.forEach((d) => writer.delete(d.ref));
    }

    await writer.close();
    await getAuth(app).deleteUser(uid);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting account:", error);
    return NextResponse.json(
      { error: "Failed to delete account" },
      { status: 500 },
    );
  }
}
