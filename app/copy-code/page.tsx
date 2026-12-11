"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Opened from the "Copy code" button in the verification email. Emails can't
 * run scripts, so the button links here with the code after the "#" (never
 * sent to the server), and this page does the copying.
 */
export default function CopyCodePage() {
  const [code, setCode] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const value = window.location.hash.slice(1);
    if (/^\d{6}$/.test(value)) {
      setCode(value);
      // Keep the code out of the address bar and browser history.
      history.replaceState(null, "", window.location.pathname);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2400);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  const spring = reduceMotion
    ? { duration: 0.12 }
    : { type: "spring" as const, bounce: 0, duration: 0.3 };

  if (!ready) return <main className="min-h-[70vh]" />;

  if (!code) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-5 py-16">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-neutral-900">
          This link has no code
        </h1>
        <p className="mt-3 text-[17px] leading-relaxed text-neutral-500">
          Open the latest email from Mori Prep and tap Copy code again, or type
          the six digits on the sign-up page.
        </p>
        <Link
          href="/signup"
          className="mt-8 inline-flex h-11 w-fit items-center rounded-full bg-neutral-900 px-[22px] text-[15px] font-medium text-white transition-transform duration-100 active:scale-[0.97]"
        >
          Go to sign-up
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-5 py-16">
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-neutral-900">
        Your sign-up code
      </h1>
      <p className="mt-3 text-[17px] leading-relaxed text-neutral-500">
        Copy it, then go back to the sign-up page and paste it into the boxes.
      </p>

      <div className="mt-8 rounded-[22px] bg-[#f5f5f7] px-3 pb-6 pt-6">
        <div
          className="flex select-all justify-center gap-1.5"
          aria-label={`Code ${code.split("").join(" ")}`}
        >
          {code.split("").map((digit, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={[
                "flex h-[52px] w-11 items-center justify-center rounded-xl border border-black/[0.08] bg-white text-[28px] font-semibold tabular-nums text-neutral-900 shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
                i === 3 ? "ml-2" : "",
              ].join(" ")}
            >
              {digit}
            </span>
          ))}
        </div>

        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={copy}
            className="relative inline-flex h-11 min-w-[148px] items-center justify-center overflow-hidden rounded-full bg-neutral-900 px-[22px] text-[15px] font-medium text-white transition-transform duration-100 ease-out active:scale-[0.97]"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {copied ? (
                <motion.span
                  key="copied"
                  initial={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -14 }}
                  transition={spring}
                  className="inline-flex items-center gap-1.5"
                >
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m4.5 10.5 3.5 3.5 7.5-8" />
                  </svg>
                  Copied
                </motion.span>
              ) : (
                <motion.span
                  key="copy"
                  initial={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -14 }}
                  transition={spring}
                >
                  Copy code
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>

        <p
          aria-live="polite"
          className="mt-3.5 min-h-[18px] text-center text-[13px] text-neutral-400"
        >
          {failed
            ? "Your browser blocked copying. Press and hold the digits to copy them."
            : copied
              ? "Copied. Paste it on the sign-up page."
              : "Works for 10 minutes"}
        </p>
      </div>
    </main>
  );
}
