import { handleAuthError, verifyAuthToken } from "@/lib/auth-verification";
import { db, doc, getDoc, setDoc } from "@/lib/firebase-server";
import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";

/** The weekly email is off until the student turns it on. */
export async function GET(request: NextRequest) {
  try {
    const uid = await verifyAuthToken(request);
    if (!db) return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    const snap = await getDoc(doc(db, "emailPreferences", uid));
    return NextResponse.json({ weekly: snap.exists() && snap.data()?.weekly === true });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const uid = await verifyAuthToken(request);
    if (!db) return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    const body = await request.json().catch(() => null);
    if (typeof body?.weekly !== "boolean") {
      return NextResponse.json({ error: "Invalid value" }, { status: 400 });
    }
    const ref = doc(db, "emailPreferences", uid);
    const current = await getDoc(ref);
    const token = current.exists() ? current.data()?.unsubscribeToken : null;
    await setDoc(
      ref,
      {
        userId: uid,
        weekly: body.weekly,
        unsubscribeToken: token || randomBytes(24).toString("base64url"),
      },
      { merge: true },
    );
    return NextResponse.json({ weekly: body.weekly });
  } catch (error) {
    return handleAuthError(error);
  }
}
