import type { User } from "firebase/auth";

/**
 * Client side of /api/user/signup-notify, which announces new accounts in
 * Discord. Both calls are best effort and never throw; the server does the
 * real checks (account age, once per account).
 */

const NEW_ACCOUNT_WINDOW_MS = 60 * 60 * 1000;

async function send(user: User, stage: "signup" | "profile") {
  const token = await user.getIdToken();
  return fetch("/api/user/signup-notify", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ stage }),
    // Onboarding navigates away right after this; keep the request alive.
    keepalive: true,
  });
}

/** After sign-in: announce the account if it was just created. */
export async function notifySignupIfNew(user: User) {
  const createdAt = Date.parse(user.metadata.creationTime ?? "");
  if (!Number.isFinite(createdAt)) return;
  if (Date.now() - createdAt > NEW_ACCOUNT_WINDOW_MS) return;

  const key = `signup-notified:${user.uid}`;
  try {
    if (localStorage.getItem(key)) return;
  } catch {
    // Storage blocked: the server still deduplicates.
  }

  try {
    const res = await send(user, "signup");
    if (res.ok) {
      try {
        localStorage.setItem(key, "1");
      } catch {}
    }
  } catch {}
}

/** After onboarding is saved: add the answers to the signup message. */
export async function notifySignupProfile(user: User) {
  try {
    await send(user, "profile");
  } catch {}
}
