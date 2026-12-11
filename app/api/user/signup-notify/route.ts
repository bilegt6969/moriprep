import { getAdminApp, verifyIdToken } from "@/lib/auth/server";
import { rateLimit } from "@/lib/rate-limit";
import {
  anyChannelEnabled,
  sendDiscord,
  sendEmail,
  sendTelegram,
  type Announcement,
  type Field,
} from "@/lib/signup-notify-channels";
import { getAuth, type UserRecord } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";

/**
 * Announces new accounts on Discord, Telegram and email (whichever are
 * configured; see lib/signup-notify-channels.ts).
 *
 * Two calls from the browser, both with the user's ID token:
 * - `{ stage: "signup" }` right after the first sign-in. Sends what Firebase
 *   Auth knows (name, email, sign-in method). Only accounts made in the last
 *   hour are announced, and the `signupNotifications/{uid}` document
 *   (server-only under the Firestore rules) keeps it to once per account.
 * - `{ stage: "profile" }` when onboarding is saved. Adds the onboarding
 *   answers from `users/{uid}`: Discord and Telegram edit their message,
 *   email sends a second one.
 */

const MAX_ACCOUNT_AGE_MS = 60 * 60 * 1000;

const PROVIDER_NAMES: Record<string, string> = {
  password: "Email",
  "google.com": "Google",
  "apple.com": "Apple",
  "facebook.com": "Facebook",
  "github.com": "GitHub",
  phone: "Phone",
};

const ROLE_NAMES: Record<string, string> = {
  student: "Student",
  parent: "Parent",
  teacher: "Teacher",
  tutor: "Tutor",
};

/** Trims a user-supplied value to fit a message field. */
function text(value: unknown, max = 200): string | null {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) {
    const parts = value.filter(
      (v) => typeof v === "string" || typeof v === "number",
    );
    return parts.length ? text(parts.join(", "), max) : null;
  }
  if (typeof value !== "string" && typeof value !== "number") return null;
  const s = String(value).trim();
  return s ? s.slice(0, max) : null;
}

function providerOf(user: UserRecord) {
  const id = user.providerData[0]?.providerId ?? "password";
  return PROVIDER_NAMES[id] ?? id;
}

function authFields(user: UserRecord): Field[] {
  return [
    { name: "Name", value: text(user.displayName) ?? "—" },
    { name: "Email", value: text(user.email) ?? "—" },
    { name: "Signed up with", value: providerOf(user) },
    { name: "Email verified", value: user.emailVerified ? "Yes" : "No" },
    { name: "UID", value: user.uid },
  ];
}

function profileFields(profile: Record<string, unknown>): Field[] {
  const role = text(profile.role);
  const grade = [text(profile.grade, 20), text(profile.classLetter, 10)]
    .filter(Boolean)
    .join("");
  const rw = text(profile.bestRwScore);
  const math = text(profile.bestMathScore);
  const candidates: [string, string | null][] = [
    ["Role", role ? (ROLE_NAMES[role] ?? role) : null],
    // parentName is the province or city the school is in (school-search.tsx).
    ["Province", text(profile.parentName)],
    ["School", text(profile.school)],
    ["Grade", grade || null],
    ["Graduation year", text(profile.graduationYear)],
    ["Child's graduation year", text(profile.childGraduationYear)],
    ["Students tutored", text(profile.studentsTutored)],
    ["SAT students at school", text(profile.schoolSatStudents)],
    ["SAT test dates", text(profile.satTestDates)],
    ["Best SAT score", text(profile.bestTotalScore)],
    ["Best R&W / Math", rw || math ? `${rw ?? "—"} / ${math ?? "—"}` : null],
    ["Goal score", text(profile.goalScore)],
    ["Heard about us from", text(profile.howDidYouHear)],
  ];
  return candidates
    .filter((c): c is [string, string] => c[1] !== null)
    .map(([name, value]) => ({ name, value }));
}

function announcement(
  stage: Announcement["stage"],
  user: UserRecord,
  extra: Field[] = [],
): Announcement {
  const createdAt = new Date(user.metadata.creationTime);
  return {
    stage,
    name: text(user.displayName, 80) ?? text(user.email, 80) ?? "Someone",
    fields: [...authFields(user), ...extra],
    photoURL: user.photoURL?.startsWith("https://") ? user.photoURL : undefined,
    createdAt: Number.isFinite(createdAt.getTime()) ? createdAt : undefined,
  };
}

export async function POST(request: NextRequest) {
  if (!anyChannelEnabled()) {
    return NextResponse.json({ status: "disabled" });
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const decoded = await verifyIdToken(authHeader.slice("Bearer ".length));
  if (!decoded) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!rateLimit(`signup-notify:${decoded.uid}`, 5, 60_000).ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    stage?: unknown;
  };
  const stage = body.stage === "profile" ? "profile" : "signup";

  try {
    const app = getAdminApp();
    const firestore = getFirestore(app);
    const marker = firestore.collection("signupNotifications").doc(decoded.uid);
    const user = await getAuth(app).getUser(decoded.uid);

    if (stage === "profile") {
      return await addProfile(firestore, marker, user);
    }

    const createdAt = new Date(user.metadata.creationTime).getTime();
    if (
      !Number.isFinite(createdAt) ||
      Date.now() - createdAt > MAX_ACCOUNT_AGE_MS
    ) {
      return NextResponse.json({ status: "not-new" });
    }

    // create() fails if the document exists, so concurrent calls for the same
    // account announce it only once.
    try {
      await marker.create({
        createdAt: new Date(createdAt),
        provider: providerOf(user),
      });
    } catch {
      return NextResponse.json({ status: "already-sent" });
    }

    const a = announcement("signup", user);
    const [discordId, telegramId, emailId] = await Promise.all([
      sendDiscord(a),
      sendTelegram(a),
      sendEmail(a),
    ]);

    if (discordId === null && telegramId === null && emailId === null) {
      // Nothing went out: let a later sign-in try again.
      await marker.delete().catch(() => {});
      return NextResponse.json({ status: "send-failed" }, { status: 502 });
    }

    const ids: Record<string, string> = {};
    if (discordId) ids.messageId = discordId;
    if (telegramId) ids.telegramMessageId = telegramId;
    if (Object.keys(ids).length) await marker.update(ids).catch(() => {});

    return NextResponse.json({ status: "sent" });
  } catch (error) {
    console.error("signup-notify error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

async function addProfile(
  firestore: FirebaseFirestore.Firestore,
  marker: FirebaseFirestore.DocumentReference,
  user: UserRecord,
) {
  // Claim the update so it happens once, and only for announced accounts.
  const claimed = await firestore.runTransaction(async (tx) => {
    const snap = await tx.get(marker);
    const data = snap.data();
    if (!data || data.profileAddedAt) return null;
    tx.update(marker, { profileAddedAt: FieldValue.serverTimestamp() });
    return data as { messageId?: string; telegramMessageId?: string };
  });
  if (!claimed) {
    return NextResponse.json({ status: "nothing-to-update" });
  }

  const profileSnap = await firestore.collection("users").doc(user.uid).get();
  const a = announcement("profile", user, profileFields(profileSnap.data() ?? {}));

  const results = await Promise.all([
    // Only edit messages that exist; never post a second Discord ping.
    claimed.messageId ? sendDiscord(a, String(claimed.messageId)) : null,
    claimed.telegramMessageId
      ? sendTelegram(a, String(claimed.telegramMessageId))
      : null,
    sendEmail(a),
  ]);

  if (results.every((r) => r === null)) {
    await marker
      .update({ profileAddedAt: FieldValue.delete() })
      .catch(() => {});
    return NextResponse.json({ status: "send-failed" }, { status: 502 });
  }
  return NextResponse.json({ status: "updated" });
}
