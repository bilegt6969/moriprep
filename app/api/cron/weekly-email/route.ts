import { getAdminApp } from "@/lib/auth/server";
import { renderWeeklyEmail, SITE_URL } from "@/lib/email-templates";
import { collection, db, getDocs, query, where } from "@/lib/firebase-server";
import { loadWeek } from "@/lib/progress/load";
import { dayKey } from "@/lib/progress/summary";
import { timingSafeEqual } from "crypto";
import { getAuth } from "firebase-admin/auth";
import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;
/** Resend takes at most 100 emails in one call. */
const BATCH = 50;
/** Stop starting new batches after this, so the run ends cleanly. */
const TIME_BUDGET_MS = 45_000;

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const a = Buffer.from(request.headers.get("authorization") ?? "");
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * GET /api/cron/weekly-email, called by Vercel (vercel.json) on Sunday
 * morning in Ulaanbaatar. Only students who turned the email on get one, and
 * `lastSent` stops a repeated run sending it twice.
 */
export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.WEEKLY_EMAIL_FROM || process.env.SIGNUP_CODE_EMAIL_FROM;
  if (!db || !apiKey || !from) {
    return NextResponse.json({ error: "Email is not configured" }, { status: 500 });
  }

  const started = Date.now();
  const now = new Date();
  const today = dayKey(now);
  const auth = getAuth(getAdminApp());
  const snap = await getDocs(query(collection(db, "emailPreferences"), where("weekly", "==", true)));
  const waiting = snap.docs.filter((d) => d.data()?.lastSent !== today);

  let sent = 0;
  let failed = 0;
  let index = 0;
  for (; index < waiting.length && Date.now() - started < TIME_BUDGET_MS; index += BATCH) {
    const prepared = await Promise.all(
      waiting.slice(index, index + BATCH).map(async (d) => {
        try {
          const [user, progress] = await Promise.all([auth.getUser(d.id), loadWeek(d.id, now)]);
          if (!user.email || user.disabled || !progress) return null;
          const unsubscribe = `${SITE_URL}/api/email/unsubscribe?token=${d.data()?.unsubscribeToken}`;
          const mail = renderWeeklyEmail({ ...progress, unsubscribe });
          return {
            uid: d.id,
            message: {
              from,
              to: [user.email],
              ...mail,
              headers: {
                "List-Unsubscribe": `<${unsubscribe}>`,
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
              },
            },
          };
        } catch (error) {
          // One missing account must not stop everyone else's email.
          console.error("Weekly email skipped:", error instanceof Error ? error.message : "error");
          return null;
        }
      }),
    );
    const ready = prepared.filter((p) => p !== null);
    failed += prepared.length - ready.length;
    if (!ready.length) continue;

    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(ready.map((r) => r.message)),
    }).catch(() => null);
    if (!res?.ok) {
      console.error("Weekly email batch failed:", res?.status ?? "network");
      failed += ready.length;
      continue;
    }
    sent += ready.length;
    await Promise.all(
      ready.map((r) =>
        db!.collection("emailPreferences").doc(r.uid).set({ lastSent: today }, { merge: true }),
      ),
    );
  }

  return NextResponse.json({ sent, failed, left: Math.max(0, waiting.length - index) });
}
