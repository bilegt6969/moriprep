"use client";

import { auth } from "@/lib/firebase";
import type { Auth } from "firebase/auth";
import { useEffect, useState } from "react";

/**
 * The signed-in user's uid (null for guests). `ready` turns true once
 * Firebase has reported, so per-user storage isn't read under the wrong key.
 */
export function useAuthUid(): { uid: string | null; ready: boolean } {
  const [state, setState] = useState<{ uid: string | null; ready: boolean }>({
    uid: null,
    ready: false,
  });

  useEffect(() => {
    if (!auth) {
      setState({ uid: null, ready: true });
      return;
    }
    return (auth as Auth).onAuthStateChanged((user) =>
      setState({ uid: user?.uid ?? null, ready: true }),
    );
  }, []);

  return state;
}
