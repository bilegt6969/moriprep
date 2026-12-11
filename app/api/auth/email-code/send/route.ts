import { getAdminApp } from "@/lib/auth/server";
import {
  CODE_TTL_MS,
  RESEND_COOLDOWN_MS,
  emailKey,
  hashCode,
  newCode,
  normalizeEmail,
  sendCodeEmail,
} from "@/lib/email-code";
import { rateLimit } from "@/lib/rate-limit";
import { randomBytes } from "crypto";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";

/**
 * Emails a 6-digit code to an address that wants an email/password account.
 *
 * Responds `{ status: "sent" }`, or `{ status: "unavailable" }` when email
 * can't be delivered (e.g. Resend's sender domain isn't verified yet), so the
 * signup page can fall back to creating the account without a code.
 */
export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(`email-code-send:${ip}`, 10, 10 * 60_000).ok) {
    return NextResponse.json(
      { error: "Too many codes requested. Try again in a few minutes." },
      { status: 429 },
    );
  }

  const body = (await request.json().catch(() => ({}))) as { email?: unknown };
  const email = normalizeEmail(body.email);
  if (!email) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ status: "unavailable" });
  }

  try {
    const app = getAdminApp();

    const existing = await getAuth(app)
      .getUserByEmail(email)
      .catch(() => null);
    if (existing) {
      return NextResponse.json(
        {
          error: "An account with this email already exists. Sign in instead.",
        },
        { status: 409 },
      );
    }

    const ref = getFirestore(app).collection("emailCodes").doc(emailKey(email));
    const previous = (await ref.get()).data();
    const sentAt = previous?.sentAt?.toMillis?.() ?? 0;
    const wait = sentAt + RESEND_COOLDOWN_MS - Date.now();
    if (wait > 0) {
      return NextResponse.json(
        { error: "A code was just sent.", retryAfter: Math.ceil(wait / 1000) },
        { status: 429 },
      );
    }

    const code = newCode();
    const salt = randomBytes(16).toString("hex");
    await ref.set({
      salt,
      codeHash: hashCode(email, code, salt),
      attempts: 0,
      sentAt: new Date(),
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
    });

    if (!(await sendCodeEmail(email, code))) {
      await ref.delete().catch(() => {});
      return NextResponse.json({ status: "unavailable" });
    }

    return NextResponse.json({ status: "sent" });
  } catch (error) {
    console.error("email-code send error:", error);
    return NextResponse.json(
      { error: "Couldn't send the code. Try again." },
      { status: 500 },
    );
  }
}
