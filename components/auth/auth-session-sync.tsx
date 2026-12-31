"use client";

import { auth } from "@/lib/firebase";
import { rememberSignedIn } from "@/lib/public-intro";
import { notifySignupIfNew } from "@/lib/signup-notify";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect } from "react";

export function AuthSessionSync() {
  useEffect(() => {
    if (!auth) return;

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      rememberSignedIn(!!user);
      // Announce brand-new accounts in Discord (best effort).
      if (user) void notifySignupIfNew(user);
    });

    return () => unsubscribe();
  }, []);

  return null;
}
