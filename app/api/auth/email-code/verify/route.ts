import { getAdminApp } from "@/lib/auth/server";
import {
  CODE_LENGTH,
  MAX_ATTEMPTS,
  codeMatches,
  emailKey,
  hashCode,
  normalizeEmail,
} from "@/lib/email-code";
import { rateLimit } from "@/lib/rate-limit";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";

/**
 * Checks the emailed code and, when it matches, creates the email/password
 * account with the address already marked as verified. The browser then
 * signs in with the same email and password.
 */
export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  // Generous because a class can share one address; each code allows 5 tries.
  if (!rateLimit(`email-code-verify:${ip}`, 200, 10 * 60_000).ok) {
    return NextResponse.json(
      { error: "Too many tries. Wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    email?: unknown;
    code?: unknown;
    password?: unknown;
  };
  const email = normalizeEmail(body.email);
  const code = typeof body.code === "string" ? body.code.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code)) {
    return NextResponse.json(
      { error: "Enter the 6-digit code from the email." },
      { status: 400 },
    );
  }
  if (password.length < 6 || password.length > 128) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters." },
      { status: 400 },
    );
  }

  try {
    const app = getAdminApp();
    const firestore = getFirestore(app);
    const ref = firestore.collection("emailCodes").doc(emailKey(email));

    // Count the try and check the code in one transaction, so parallel
    // guesses can't get past the attempt limit.
    const result = await firestore.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.data();
      if (!data) return "missing" as const;
      if ((data.expiresAt?.toMillis?.() ?? 0) < Date.now()) {
        tx.delete(ref);
        return "expired" as const;
      }
      if ((data.attempts ?? 0) >= MAX_ATTEMPTS) {
        tx.delete(ref);
        return "locked" as const;
      }
      if (!codeMatches(data.codeHash, hashCode(email, code, data.salt))) {
        tx.update(ref, { attempts: (data.attempts ?? 0) + 1 });
        return (data.attempts ?? 0) + 1 >= MAX_ATTEMPTS
          ? ("locked" as const)
          : ("wrong" as const);
      }
      tx.delete(ref);
      return "ok" as const;
    });

    if (result === "wrong") {
      return NextResponse.json(
        { error: "That code isn't right. Check the email and try again." },
        { status: 400 },
      );
    }
    if (result !== "ok") {
      return NextResponse.json(
        {
          error:
            result === "locked"
              ? "Too many wrong codes. Send a new one."
              : "This code has expired. Send a new one.",
          expired: true,
        },
        { status: 410 },
      );
    }

    try {
      await getAuth(app).createUser({ email, password, emailVerified: true });
    } catch (error) {
      const codeName = (error as { code?: string }).code;
      if (codeName === "auth/email-already-exists") {
        return NextResponse.json(
          {
            error:
              "An account with this email already exists. Sign in instead.",
          },
          { status: 409 },
        );
      }
      if (codeName === "auth/invalid-password") {
        return NextResponse.json(
          { error: "Password must be at least 6 characters." },
          { status: 400 },
        );
      }
      throw error;
    }

    return NextResponse.json({ status: "created" });
  } catch (error) {
    console.error("email-code verify error:", error);
    return NextResponse.json(
      { error: "Couldn't check the code. Try again." },
      { status: 500 },
    );
  }
}
