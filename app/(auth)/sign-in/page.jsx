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
import { MpDialog } from "@/components/mp/dialog";
import {
  AuthError,
  AuthHeader,
  AuthLoading,
  GoogleButton,
  OrDivider,
  Spinner,
} from "components/auth/auth-ui";
import {
  InAppBrowserNotice,
  useInAppBrowser,
} from "components/auth/in-app-browser-notice";
import { OnboardingFlow } from "components/auth/onboarding-flow";
import { PasswordInput } from "components/auth/password-input";
import LiteNavbar from "components/LiteNavbar";
import {
  getRedirectResult,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * @type {import("firebase/auth").Auth | null}
 */
const typedAuth = auth;

function SignInContent({
  email,
  setEmail,
  password,
  setPassword,
  error,
  setError,
  loading,
  setLoading,
  resetEmail,
  setResetEmail,
  resetSent,
  setResetSent,
  resetError,
  setResetError,
  showReset,
  setShowReset,
}) {
  const inAppBrowser = useInAppBrowser();
  const [signUpHref, setSignUpHref] = useState("/signup");
  useEffect(() => setSignUpHref(withNext("/signup")), []);

  const handleEmailSignIn = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (!typedAuth) {
        throw new Error("Firebase authentication is not available");
      }
      await signInWithEmailAndPassword(typedAuth, email.trim(), password);
      // onAuthStateChanged routes from here; keep the spinner until it does.
    } catch (err) {
      console.error("Email sign-in error:", err);
      setError(
        authErrorMessage(err, "Couldn't sign you in. Please try again."),
      );
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError("");
    try {
      if (!typedAuth || !googleProvider) {
        throw new Error("Firebase authentication is not available");
      }
      await signInWithPopup(typedAuth, googleProvider);
      // onAuthStateChanged routes from here; keep the spinner until it does.
    } catch (err) {
      if (isDismissedPopup(err)) {
        setLoading(false);
        return;
      }
      console.error("Google sign-in error:", err);
      // If the popup is blocked, fall back to a full-page redirect
      if (isPopupBlocked(err) && canRedirectSignIn()) {
        try {
          await signInWithRedirect(typedAuth, googleProvider);
          return; // page is navigating away
        } catch (redirectErr) {
          setError(
            authErrorMessage(redirectErr, "Couldn't sign in with Google."),
          );
        }
      } else {
        setError(authErrorMessage(err, "Couldn't sign in with Google."));
      }
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(4px)", y: 10 }}
      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="mp mx-auto max-w-[400px] px-4 pb-16 pt-8 font-sans antialiased sm:pt-14"
    >
      <AuthHeader title="Welcome back" body="Sign in to pick up where you left off." />

      {error && <AuthError>{error}</AuthError>}

      <form onSubmit={handleEmailSignIn} className="mt-7 flex flex-col gap-3">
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
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mp-field"
          placeholder="Password"
        />
        <button
          type="button"
          onClick={() => {
            setResetEmail(email);
            setResetSent(false);
            setResetError("");
            setShowReset(true);
          }}
          className="-my-1 self-end rounded-full px-1 py-2 text-[14px] font-medium text-[var(--mp-muted)] transition-colors hover:text-[var(--mp-ink)]"
        >
          Forgot password?
        </button>
        <button
          type="submit"
          disabled={loading}
          className="mp-btn mp-btn--ink mp-btn--lg mp-press"
        >
          {loading ? <Spinner label="Signing in…" /> : "Sign in"}
        </button>
      </form>

      <OrDivider />

      {inAppBrowser ? (
        <InAppBrowserNotice app={inAppBrowser} />
      ) : (
        <GoogleButton onClick={handleGoogleSignIn} disabled={loading}>
          Sign in with Google
        </GoogleButton>
      )}

      <p className="mt-7 text-center text-[15px] text-[var(--mp-muted)]">
        Don't have an account?{" "}
        <Link
          href={signUpHref}
          className="-my-2 inline-block py-2 font-semibold text-[var(--mp-ink)] hover:underline"
        >
          Sign up
        </Link>
      </p>
    </motion.div>
  );
}

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState("");
  const [showReset, setShowReset] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const router = useRouter();

  // Surface redirect errors only; routing is handled by the listener below
  useEffect(() => {
    if (!typedAuth) return;
    getRedirectResult(typedAuth).catch((err) => {
      console.error("Redirect result error:", err);
      setError(authErrorMessage(err, "Couldn't finish signing you in."));
    });
  }, []);

  // Restore session / react to any sign-in and route accordingly
  useEffect(() => {
    if (!typedAuth) {
      setCheckingAuth(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(typedAuth, async (user) => {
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

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setResetError("");
    try {
      if (!typedAuth) {
        throw new Error("Firebase authentication is not available");
      }
      await sendPasswordResetEmail(typedAuth, resetEmail.trim());
      setResetSent(true);
    } catch (err) {
      console.error("Password reset error:", err);
      setResetError(authErrorMessage(err, "Couldn't send the reset email."));
    }
  };

  const closeReset = () => {
    setShowReset(false);
    setResetSent(false);
    setResetError("");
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
      <SignInContent
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        error={error}
        setError={setError}
        loading={loading}
        setLoading={setLoading}
        resetEmail={resetEmail}
        setResetEmail={setResetEmail}
        resetSent={resetSent}
        setResetSent={setResetSent}
        resetError={resetError}
        setResetError={setResetError}
        showReset={showReset}
        setShowReset={setShowReset}
      />

      <MpDialog
        open={showReset}
        onClose={closeReset}
        title={resetSent ? "Check your email" : "Reset your password"}
      >
        {resetSent ? (
          <div aria-live="polite">
            <p className="mp-lede !text-[15.5px]">
              If an account uses {resetEmail.trim()}, a reset link is on its way.
              Check your inbox and spam folder.
            </p>
            <button
              type="button"
              autoFocus
              onClick={closeReset}
              className="mp-btn mp-btn--ink mp-btn--lg mp-press mt-6"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handlePasswordReset}>
            <p className="mp-lede !text-[15.5px]">
              Enter your email and we&apos;ll send you a link to set a new one.
            </p>
            <label htmlFor="reset-email" className="sr-only">
              Email
            </label>
            <input
              id="reset-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              aria-invalid={!!resetError}
              className="mp-field mt-5"
              placeholder="Email"
            />
            {resetError && (
              <p role="alert" className="mt-2 px-1 text-[14px] font-medium text-[#b42318]">
                {resetError}
              </p>
            )}
            <button type="submit" className="mp-btn mp-btn--ink mp-btn--lg mp-press mt-4">
              Send link
            </button>
          </form>
        )}
      </MpDialog>
    </>
  );
}
