"use client";

import {
  authErrorMessage,
  isDismissedPopup,
  isPopupBlocked,
  nextPath,
  withNext,
} from "@/lib/auth/messages";
import { auth, canRedirectSignIn, googleProvider } from "@/lib/firebase";
import { hasCompletedOnboarding } from "@/lib/onboarding";
import {
  EmailCodeStep,
  type CodeResult,
} from "components/auth/email-code-step";
import {
  InAppBrowserNotice,
  useInAppBrowser,
} from "components/auth/in-app-browser-notice";
import { OnboardingFlow } from "components/auth/onboarding-flow";
import { PasswordInput } from "components/auth/password-input";
import LiteNavbar from "components/LiteNavbar";
import type { Auth, GoogleAuthProvider } from "firebase/auth";
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

/**
 * Form ⇄ code: the code screen comes in from the right and goes back out to
 * the right, so "Change email" retraces the path. Reduced motion cross-fades.
 */
function stepVariants(reduceMotion: boolean | null) {
  const spring = { type: "spring" as const, bounce: 0, duration: 0.4 };
  if (reduceMotion) {
    return {
      enter: { opacity: 0 },
      center: { opacity: 1, transition: { duration: 0.15 } },
      exit: { opacity: 0, transition: { duration: 0.15 } },
    };
  }
  return {
    enter: (dir: number) => ({ opacity: 0, x: dir * 32 }),
    center: { opacity: 1, x: 0, transition: spring },
    exit: (dir: number) => ({
      opacity: 0,
      x: dir * -32,
      transition: { ...spring, duration: 0.25 },
    }),
  };
}

function SignUpContent() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  // "code": waiting for the 6-digit code emailed to `email`.
  const [step, setStep] = useState<"form" | "code">("form");
  const reduceMotion = useReducedMotion();
  const inAppBrowser = useInAppBrowser();
  const [signInHref, setSignInHref] = useState("/sign-in");
  useEffect(() => setSignInHref(withNext("/sign-in")), []);
  const router = useRouter();

  // Surface errors from a Google redirect (used when the popup is blocked)
  useEffect(() => {
    if (!auth) return;
    getRedirectResult(auth as Auth).catch((err) => {
      console.error("Redirect result error:", err);
      setError(authErrorMessage(err, "Couldn't finish signing you up."));
    });
  }, []);

  // Restore session on load and route accordingly
  useEffect(() => {
    if (!auth) {
      setCheckingAuth(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth as Auth, async (user) => {
      if (!user) {
        setCheckingAuth(false);
        return;
      }
      if (await hasCompletedOnboarding(user)) {
        router.replace(nextPath());
      } else {
        setShowOnboarding(true);
        setCheckingAuth(false);
      }
    });
    return unsubscribe;
  }, [router]);

  /** Asks the server to email a code. */
  const requestCode = async (): Promise<
    | { status: "sent" }
    | { status: "unavailable" }
    | { status: "wait"; error: string }
    | { status: "error"; error: string }
  > => {
    try {
      const res = await fetch("/api/auth/email-code/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.status === "sent" || data.status === "unavailable")) {
        return { status: data.status };
      }
      if (data.retryAfter != null) {
        return {
          status: "wait",
          error: `Wait ${data.retryAfter}s before asking for another code.`,
        };
      }
      return {
        status: "error",
        error: data.error || "Couldn't send the code. Try again.",
      };
    } catch {
      return {
        status: "error",
        error: "Couldn't reach the server. Check your connection.",
      };
    }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (!auth) throw new Error("Auth not initialized");
      const sent = await requestCode();
      // "wait" means a code went to this address seconds ago: let them enter it.
      if (sent.status === "sent" || sent.status === "wait") {
        setStep("code");
        setLoading(false);
        return;
      }
      if (sent.status === "error") {
        setError(sent.error);
        setLoading(false);
        return;
      }
      // Every email account is confirmed with a code; never skip it.
      setError(
        "We couldn't send the code right now. Try again in a minute, or sign up with Google.",
      );
      setLoading(false);
    } catch (err) {
      console.error("Email sign-up error:", err);
      setError(authErrorMessage(err, "Couldn't create your account."));
      setLoading(false);
    }
  };

  const verifyCode = async (code: string): Promise<CodeResult> => {
    try {
      const res = await fetch("/api/auth/email-code/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          error: data.error || "Couldn't check the code. Try again.",
          expired: !!data.expired,
        };
      }
      // The account now exists with a verified email; sign in to it.
      try {
        await signInWithEmailAndPassword(auth as Auth, email.trim(), password);
      } catch (err) {
        console.error("Sign-in after sign-up error:", err);
        return {
          ok: false,
          error:
            "Your account is ready, but we couldn't sign you in. Go to Sign in and use your email and password.",
        };
      }
      // onAuthStateChanged shows onboarding from here.
      return { ok: true };
    } catch (err) {
      console.error("Code verification error:", err);
      return {
        ok: false,
        error: authErrorMessage(err, "Couldn't finish signing you up."),
      };
    }
  };

  const resendCode = async (): Promise<CodeResult> => {
    const sent = await requestCode();
    if (sent.status === "sent") return { ok: true };
    return {
      ok: false,
      error:
        sent.status === "error" || sent.status === "wait"
          ? sent.error
          : "Couldn't send a new code right now. Try again soon.",
    };
  };

  const handleGoogleSignUp = async () => {
    setLoading(true);
    setError("");
    try {
      if (!auth || !googleProvider) throw new Error("Auth not initialized");
      await signInWithPopup(auth as Auth, googleProvider as GoogleAuthProvider);
      // onAuthStateChanged routes from here (returning users skip onboarding).
    } catch (err) {
      if (isDismissedPopup(err)) {
        setLoading(false);
        return;
      }
      console.error("Google sign-up error:", err);
      if (isPopupBlocked(err) && canRedirectSignIn() && auth && googleProvider) {
        try {
          await signInWithRedirect(
            auth as Auth,
            googleProvider as GoogleAuthProvider,
          );
          return; // page is navigating away
        } catch (redirectErr) {
          setError(
            authErrorMessage(redirectErr, "Couldn't sign up with Google."),
          );
        }
      } else {
        setError(authErrorMessage(err, "Couldn't sign up with Google."));
      }
      setLoading(false);
    }
  };

  const handleOnboardingComplete = () => {
    router.push(nextPath());
  };

  // Avoid flashing the signup form while the session is being restored
  if (checkingAuth) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-md items-center justify-center px-4 py-16">
        <svg
          role="status"
          aria-label="Checking session…"
          className="h-6 w-6 animate-spin text-neutral-400"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </div>
    );
  }

  if (showOnboarding) {
    return <OnboardingFlow onComplete={handleOnboardingComplete} />;
  }

  return (
    <>
      <LiteNavbar />
      <motion.div
        initial={{ opacity: 0, filter: "blur(4px)", y: 10 }}
        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto flex min-h-[50vh] max-w-md flex-col justify-center px-4 py-16"
      >
        <AnimatePresence
          mode="wait"
          initial={false}
          custom={step === "code" ? 1 : -1}
        >
          {step === "form" ? (
            <motion.div
              key="form"
              custom={-1}
              variants={stepVariants(reduceMotion)}
              initial="enter"
              animate="center"
              exit="exit"
            >
              <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
                Create an account
              </h1>
              <p className="mt-2 text-sm text-neutral-500">
                Free forever. Setting up takes about a minute.
              </p>

              {error && (
                <motion.p
                  role="alert"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-600 border border-red-100"
                >
                  {error}
                </motion.p>
              )}

              <form
                onSubmit={handleEmailSignUp}
                className="mt-8 flex flex-col gap-5"
              >
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="email"
                    className="text-sm font-medium text-neutral-900"
                  >
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-neutral-900 shadow-sm transition-[border-color,box-shadow] placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    placeholder="you@example.com"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-neutral-900"
                  >
                    Password
                  </label>
                  <PasswordInput
                    id="password"
                    maxLength={128}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-neutral-900 shadow-sm transition-[border-color,box-shadow] placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    placeholder="••••••••"
                    aria-describedby="password-hint"
                    autoComplete="new-password"
                  />
                  <p id="password-hint" className="text-xs text-neutral-500">
                    At least 6 characters.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 flex w-full items-center justify-center rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition-[background-color,transform] hover:bg-neutral-800 active:scale-[0.96] disabled:opacity-70 disabled:active:scale-100"
                >
                  {loading ? (
                    <svg
                      role="status"
                      aria-label="Creating account…"
                      className="h-4 w-4 animate-spin text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                  ) : (
                    "Sign up"
                  )}
                </button>
              </form>

              <div className="relative mt-8 flex items-center justify-center">
                <span className="absolute bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  OR
                </span>
                <div className="w-full border-t border-neutral-200"></div>
              </div>

              {inAppBrowser ? (
                <InAppBrowserNotice app={inAppBrowser} />
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleSignUp}
                  disabled={loading}
                  className="mt-8 flex w-full items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-medium text-neutral-900 shadow-sm transition-[background-color,transform] hover:bg-neutral-50 active:scale-[0.96] disabled:opacity-70 disabled:active:scale-100"
                >
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  Sign up with Google
                </button>
              )}

              <p className="mt-8 text-center text-sm text-neutral-500">
                Already have an account?{" "}
                <Link
                  href={signInHref}
                  className="-my-2 inline-block py-2 font-medium text-neutral-900 transition-colors hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="code"
              custom={1}
              variants={stepVariants(reduceMotion)}
              initial="enter"
              animate="center"
              exit="exit"
            >
              <EmailCodeStep
                email={email.trim()}
                onVerify={verifyCode}
                onResend={resendCode}
                onBack={() => {
                  setError("");
                  setStep("form");
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 py-16">
          <svg
            role="status"
            aria-label="Loading…"
            className="h-6 w-6 animate-spin text-neutral-400"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        </div>
      }
    >
      <SignUpContent />
    </Suspense>
  );
}
