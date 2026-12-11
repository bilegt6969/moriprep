import { getAdminApp, verifyIdToken } from "@/lib/auth/server";
import { rateLimit } from "@/lib/rate-limit";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";

/**
 * Announces a new account in Discord (DISCORD_SIGNUP_WEBHOOK_URL).
 *
 * The browser calls this once right after a user's first sign-in. Nothing the
 * client sends is trusted: the account's creation time and name come from
 * Firebase Auth, only accounts created in the last hour are announced, and a
 * `signupNotifications/{uid}` document (server-only under the Firestore rules)
 * makes sure each account is announced at most once.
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

  try {
    const app = getAdminApp();
    const user = await getAuth(app).getUser(decoded.uid);
    const createdAt = new Date(user.metadata.creationTime).getTime();
    if (!Number.isFinite(createdAt) || Date.now() - createdAt > MAX_ACCOUNT_AGE_MS) {
      return NextResponse.json({ status: "not-new" });
    }

    const providerId = user.providerData[0]?.providerId ?? "password";
    const provider = PROVIDER_NAMES[providerId] ?? providerId;

    // create() fails if the document exists, so concurrent calls for the same
    // account announce it only once.
    const marker = getFirestore(app)
      .collection("signupNotifications")
      .doc(user.uid);
    try {
      await marker.create({ createdAt: new Date(createdAt), provider });
    } catch {
      return NextResponse.json({ status: "already-sent" });
    }

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // A display name must not be able to ping @everyone or roles.
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title: "🎉 New Mori Prep user",
            color: 0x5865f2,
            fields: [
              {
                name: "Name",
                value: (user.displayName || "—").slice(0, 256),
                inline: true,
              },
              { name: "Signed up with", value: provider, inline: true },
              { name: "UID", value: `\`${user.uid}\`` },
            ],
            timestamp: new Date(createdAt).toISOString(),
          },
        ],
      }),
    });

    if (!res.ok) {
      console.error(
        "Discord signup webhook failed:",
        res.status,
        (await res.text()).slice(0, 500),
      );
      // Let a later sign-in try again.
      await marker.delete().catch(() => {});
      return NextResponse.json({ status: "webhook-failed" }, { status: 502 });
    }

    return NextResponse.json({ status: "sent" });
  } catch (error) {
    console.error("signup-notify error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
