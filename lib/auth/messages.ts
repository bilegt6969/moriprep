/**
 * Plain-language messages for Firebase Auth errors, so the sign-in and
 * sign-up forms never show raw text like "Firebase: Error (auth/...)".
 */

const MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "That email and password don't match. Try again.",
  "auth/wrong-password": "That email and password don't match. Try again.",
  "auth/user-not-found": "There's no account with that email. Sign up instead?",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/missing-email": "Enter your email address.",
  "auth/missing-password": "Enter your password.",
  "auth/user-disabled": "This account has been turned off. Contact us for help.",
  "auth/email-already-in-use":
    "An account with this email already exists. Sign in instead.",
  "auth/weak-password": "Use a password with at least 6 characters.",
  "auth/too-many-requests":
    "Too many attempts. Wait a few minutes, then try again.",
  "auth/network-request-failed":
    "Can't reach the server. Check your connection and try again.",
  "auth/account-exists-with-different-credential":
    "This email is already linked to another sign-in method. Use that one.",
  "auth/popup-blocked":
    "Your browser blocked the sign-in window. Allow pop-ups and try again.",
  "auth/unauthorized-domain":
    "Sign-in isn't enabled for this address yet. Use the main site.",
  "auth/operation-not-allowed": "This sign-in method isn't turned on.",
};

function codeOf(err: unknown): string | undefined {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

/** A message a student can act on, with a fallback for anything unexpected. */
export function authErrorMessage(err: unknown, fallback: string): string {
  const code = codeOf(err);
  return (code && MESSAGES[code]) || fallback;
}

/** The visitor closed the Google window themselves: not an error to show. */
export function isDismissedPopup(err: unknown): boolean {
  const code = codeOf(err);
  return (
    code === "auth/popup-closed-by-user" ||
    code === "auth/cancelled-popup-request" ||
    code === "auth/user-cancelled"
  );
}

export function isPopupBlocked(err: unknown): boolean {
  return codeOf(err) === "auth/popup-blocked";
}

/**
 * Where to go after signing in. Honors `?next=` from the current URL when it
 * is a same-site path (never another origin), otherwise the overview.
 */
export function nextPath(fallback = "/overview"): string {
  if (typeof window === "undefined") return fallback;
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return fallback;
  }
  return next;
}
