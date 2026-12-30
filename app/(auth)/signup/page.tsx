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
  AuthError,
  AuthHeader,
  AuthLoading,
  GoogleButton,
  OrDivider,
  Spinner,
} from "components/auth/auth-ui";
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
    return <AuthLoading />;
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
        className="mp mx-auto max-w-[400px] px-4 pb-16 pt-8 font-sans antialiased sm:pt-14"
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
              <AuthHeader
                title="Create an account"
                body="Free forever. Setting up takes about a minute."
              />

              {error && <AuthError>{error}</AuthError>}

              <form onSubmit={handleEmailSignUp} className="mt-7 flex flex-col gap-3">
                <label htmlFor="email" className="sr-only">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mp-field"
                  placeholder="Email"
                />
                <label htmlFor="password" className="sr-only">
                  Password
                </label>
                <PasswordInput
                  id="password"
                  name="password"
                  maxLength={128}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mp-field"
                  placeholder="Password"
                  aria-describedby="password-hint"
                  autoComplete="new-password"
                />
                <p id="password-hint" className="px-1 text-[13.5px] text-[var(--mp-muted)]">
                  At least 6 characters.
                </p>
                <button
                  type="submit"
                  disabled={loading}
                  className="mp-btn mp-btn--ink mp-btn--lg mp-press mt-1"
                >
                  {loading ? <Spinner label="Creating account…" /> : "Sign up"}
                </button>
              </form>

              <OrDivider />

              {inAppBrowser ? (
                <InAppBrowserNotice app={inAppBrowser} />
              ) : (
                <GoogleButton onClick={handleGoogleSignUp} disabled={loading}>
                  Sign up with Google
                </GoogleButton>
              )}

              <p className="mt-7 text-center text-[15px] text-[var(--mp-muted)]">
                Already have an account?{" "}
                <Link
                  href={signInHref}
                  className="-my-2 inline-block py-2 font-semibold text-[var(--mp-ink)] hover:underline"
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
    <Suspense fallback={<AuthLoading />}>
      <SignUpContent />
    </Suspense>
  );
}
