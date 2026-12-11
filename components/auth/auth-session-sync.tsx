"use client";

import { auth } from "@/lib/firebase";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useEffect } from "react";

const NEW_ACCOUNT_WINDOW_MS = 60 * 60 * 1000;

/**
 * Tells the server about a brand-new account so it can be announced in
 * Discord. The server checks the account's age itself and announces each
 * account at most once; the checks here only avoid needless requests.
 */
async function notifyIfNewAccount(user: User) {
  const createdAt = Date.parse(user.metadata.creationTime ?? "");
  if (!Number.isFinite(createdAt)) return;
  if (Date.now() - createdAt > NEW_ACCOUNT_WINDOW_MS) return;

  const key = `signup-notified:${user.uid}`;
  try {
    if (localStorage.getItem(key)) return;
  } catch {
    // Storage blocked: fall through, the server still deduplicates.
  }

  try {
    const token = await user.getIdToken();
    const res = await fetch("/api/user/signup-notify", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      try {
        localStorage.setItem(key, "1");
      } catch {}
    }
  } catch {
    // Best effort: never disturb the user over a notification.
  }
}

export function AuthSessionSync() {
  useEffect(() => {
    if (!auth) return;

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) void notifyIfNewAccount(user);
    });

    return () => unsubscribe();
  }, []);

  return null;
}
