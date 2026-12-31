"use client";

import { signInPath } from "@/lib/auth/messages";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

/**
 * Shows `intro` until we know someone is signed in, then `children`. The
 * intro is what the server renders, so it is what search engines read.
 * Signed-out links that carry one of `appParams` still go to sign-in.
 */
export function PublicIntroGate({
  intro,
  appParams,
  children,
}: {
  intro: ReactNode;
  appParams: string[];
  children: ReactNode;
}) {
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(() => !!auth?.currentUser);
  const params = appParams.join();

  useEffect(() => {
    if (!auth) {
      setSignedIn(true); // No Firebase set up (local work): show the app.
      return;
    }
    return onAuthStateChanged(auth, (user) => {
      setSignedIn(!!user);
      const query = new URLSearchParams(window.location.search);
      if (!user && params.split(",").some((p) => query.has(p))) {
        router.replace(signInPath());
      }
    });
  }, [params, router]);

  return signedIn ? <>{children}</> : <>{intro}</>;
}
