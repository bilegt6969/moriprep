import { getAdminApp, verifyIdToken } from "@/lib/auth/server";
import { rateLimit } from "@/lib/rate-limit";
import { getAuth, type UserRecord } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";

/**
 * Announces new accounts in Discord (DISCORD_SIGNUP_WEBHOOK_URL).
 *
 * Two calls from the browser, both with the user's ID token:
 * - `{ stage: "signup" }` right after the first sign-in. Posts a message with
 *   what Firebase Auth knows (name, email, sign-in method). Only accounts made
 *   in the last hour are announced, and the `signupNotifications/{uid}`
 *   document (server-only under the Firestore rules) keeps it to one message.
 * - `{ stage: "profile" }` when onboarding is saved. Edits that same message to
 *   add the onboarding answers read from `users/{uid}`.
 *
 * DISCORD_SIGNUP_MENTION_ID (a numeric Discord user ID) is pinged on signup.
 */

const MAX_ACCOUNT_AGE_MS = 60 * 60 * 1000;
const COLOR_NEW = 0x5865f2;
const COLOR_ONBOARDED = 0x57f287;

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
  school: "School",
};

type Field = { name: string; value: string; inline?: boolean };

/** Trims a user-supplied value to fit a Discord embed field. */
function text(value: unknown, max = 200): string | null {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) {
    const parts = value.filter((v) => typeof v === "string" || typeof v === "number");
    return parts.length ? text(parts.join(", "), max) : null;
  }
  if (typeof value !== "string" && typeof value !== "number") return null;
  const s = String(value).trim();
  return s ? s.slice(0, max) : null;
}

function authFields(user: UserRecord, provider: string): Field[] {
  return [
    { name: "Name", value: text(user.displayName) ?? "—", inline: true },
    { name: "Email", value: text(user.email) ?? "—", inline: true },
    { name: "Signed up with", value: provider, inline: true },
    {
      name: "Email verified",
      value: user.emailVerified ? "Yes" : "No",
      inline: true,
    },
    { name: "UID", value: `\`${user.uid}\`` },
  ];
}

function profileFields(profile: Record<string, unknown>): Field[] {
  const role = text(profile.role);
  const grade = [text(profile.grade, 20), text(profile.classLetter, 10)]
    .filter(Boolean)
    .join("");
  const candidates: [string, string | null][] = [
    ["Role", role ? (ROLE_NAMES[role] ?? role) : null],
    ["Parent name", text(profile.parentName)],
    ["School", text(profile.school)],
    ["Grade", grade || null],
    ["Graduation year", text(profile.graduationYear)],
    ["Child's graduation year", text(profile.childGraduationYear)],
    ["Students tutored", text(profile.studentsTutored)],
    ["SAT students at school", text(profile.schoolSatStudents)],
    ["SAT test dates", text(profile.satTestDates)],
    ["Best SAT score", text(profile.bestTotalScore)],
    ["Best R&W / Math", bestSplit(profile)],
    ["Goal score", text(profile.goalScore)],
    ["Heard about us from", text(profile.howDidYouHear)],
  ];
  return candidates
    .filter((c): c is [string, string] => c[1] !== null)
    .map(([name, value]) => ({ name, value, inline: true }));
}

function bestSplit(profile: Record<string, unknown>): string | null {
  const rw = text(profile.bestRwScore);
  const math = text(profile.bestMathScore);
  if (!rw && !math) return null;
  return `${rw ?? "—"} / ${math ?? "—"}`;
}

function mentionId(): string | null {
  const id = process.env.DISCORD_SIGNUP_MENTION_ID?.trim();
  return id && /^\d{15,21}$/.test(id) ? id : null;
}

async function discord(url: string, method: "POST" | "PATCH", body: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error(
      `Discord signup webhook ${method} failed:`,
      res.status,
      (await res.text()).slice(0, 500),
    );
    return null;
  }
  return res;
}

export async function POST(request: NextRequest) {
  const webhookUrl = process.env.DISCORD_SIGNUP_WEBHOOK_URL;
  if (!webhookUrl) {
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

  const body = (await request.json().catch(() => ({}))) as { stage?: unknown };
  const stage = body.stage === "profile" ? "profile" : "signup";

  try {
    const app = getAdminApp();
    const firestore = getFirestore(app);
    const marker = firestore.collection("signupNotifications").doc(decoded.uid);
    const user = await getAuth(app).getUser(decoded.uid);
    const providerId = user.providerData[0]?.providerId ?? "password";
    const provider = PROVIDER_NAMES[providerId] ?? providerId;

    if (stage === "profile") {
      return await addProfile({ webhookUrl, marker, firestore, user, provider });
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
      await marker.create({ createdAt: new Date(createdAt), provider });
    } catch {
      return NextResponse.json({ status: "already-sent" });
    }

    const ping = mentionId();
    const res = await discord(`${webhookUrl}?wait=true`, "POST", {
      content: ping ? `<@${ping}> New signup!` : "New signup!",
      // Only the configured person may be pinged, never by a user's name.
      allowed_mentions: { parse: [], users: ping ? [ping] : [] },
      embeds: [
        {
          title: "🎉 New Mori Prep user",
          description: "Onboarding not finished yet.",
          color: COLOR_NEW,
          fields: authFields(user, provider),
          thumbnail: user.photoURL?.startsWith("https://")
            ? { url: user.photoURL }
            : undefined,
          timestamp: new Date(createdAt).toISOString(),
        },
      ],
    });

    if (!res) {
      // Let a later sign-in try again.
      await marker.delete().catch(() => {});
      return NextResponse.json({ status: "webhook-failed" }, { status: 502 });
    }

    const message = (await res.json().catch(() => null)) as { id?: string } | null;
    if (message?.id) {
      await marker.update({ messageId: message.id }).catch(() => {});
    }
    return NextResponse.json({ status: "sent" });
  } catch (error) {
    console.error("signup-notify error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

async function addProfile({
  webhookUrl,
  marker,
  firestore,
  user,
  provider,
}: {
  webhookUrl: string;
  marker: FirebaseFirestore.DocumentReference;
  firestore: FirebaseFirestore.Firestore;
  user: UserRecord;
  provider: string;
}) {
  // Claim the update so it happens once per account.
  const messageId = await firestore.runTransaction(async (tx) => {
    const snap = await tx.get(marker);
    const data = snap.data();
    if (!data?.messageId || data.profileAddedAt) return null;
    tx.update(marker, { profileAddedAt: FieldValue.serverTimestamp() });
    return String(data.messageId);
  });
  if (!messageId || !/^\d+$/.test(messageId)) {
    return NextResponse.json({ status: "nothing-to-update" });
  }

  const profileSnap = await firestore.collection("users").doc(user.uid).get();
  const profile = profileSnap.data() ?? {};
  const createdAt = new Date(user.metadata.creationTime);

  const ping = mentionId();
  const res = await discord(`${webhookUrl}/messages/${messageId}`, "PATCH", {
    content: ping ? `<@${ping}> New signup!` : "New signup!",
    allowed_mentions: { parse: [], users: ping ? [ping] : [] },
    embeds: [
      {
        title: "🎉 New Mori Prep user",
        description: "✅ Finished onboarding.",
        color: COLOR_ONBOARDED,
        fields: [...authFields(user, provider), ...profileFields(profile)].slice(
          0,
          25,
        ),
        thumbnail: user.photoURL?.startsWith("https://")
          ? { url: user.photoURL }
          : undefined,
        timestamp: Number.isFinite(createdAt.getTime())
          ? createdAt.toISOString()
          : undefined,
      },
    ],
  });

  if (!res) {
    await marker
      .update({ profileAddedAt: FieldValue.delete() })
      .catch(() => {});
    return NextResponse.json({ status: "webhook-failed" }, { status: 502 });
  }
  return NextResponse.json({ status: "updated" });
}
