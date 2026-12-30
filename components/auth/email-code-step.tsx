"use client";

import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const LENGTH = 6;
const RESEND_SECONDS = 30;

export type CodeResult =
  | { ok: true }
  | { ok: false; error: string; expired?: boolean };

interface EmailCodeStepProps {
  email: string;
  /** Checks the code; on success the parent moves on (signs the user in). */
  onVerify: (code: string) => Promise<CodeResult>;
  onResend: () => Promise<CodeResult>;
  onBack: () => void;
}

/**
 * Six-digit code entry. One real <input> sits over six drawn boxes, so typing,
 * deleting, pasting and the OS "one-time-code" autofill all behave natively.
 */
export function EmailCodeStep({
  email,
  onVerify,
  onResend,
  onBack,
}: EmailCodeStepProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [focused, setFocused] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const inputRef = useRef<HTMLInputElement>(null);
  const shake = useAnimationControls();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const submit = async (value: string) => {
    if (verifying) return;
    setVerifying(true);
    setError("");
    setNotice("");
    const result = await onVerify(value);
    if (result.ok) return; // parent takes over; keep the verifying state
    setVerifying(false);
    setError(result.error);
    setCode("");
    if (result.expired) setSecondsLeft(0);
    inputRef.current?.focus();
    if (!reduceMotion) {
      // A short, decaying side-to-side shake: "no" without words.
      void shake.start({
        x: [0, -10, 9, -6, 4, -2, 0],
        transition: { duration: 0.42, ease: "easeOut" },
      });
    }
  };

  const handleChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, LENGTH);
    setCode(digits);
    if (error) setError("");
    if (digits.length === LENGTH) void submit(digits);
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || verifying) return;
    setError("");
    setNotice("");
    setSecondsLeft(RESEND_SECONDS);
    const result = await onResend();
    if (result.ok) {
      setNotice("New code sent.");
      setCode("");
      inputRef.current?.focus();
    } else {
      setError(result.error);
    }
  };

  const activeIndex = Math.min(code.length, LENGTH - 1);

  return (
    <div>
      <div
        aria-hidden="true"
        className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-100"
      >
        <svg
          className="h-6 w-6 text-neutral-900"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m3.5 7 8.5 6 8.5-6" />
        </svg>
      </div>

      <h1 className="text-2xl font-semibold tracking-[-0.02em] text-neutral-900">
        Check your email
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-neutral-500">
        Enter the 6-digit code we sent to{" "}
        <span className="font-medium text-neutral-900 break-all">{email}</span>.
      </p>

      <motion.div animate={shake} className="relative mt-8">
        <input
          ref={inputRef}
          id="email-code"
          aria-label="Verification code"
          aria-invalid={!!error}
          aria-describedby="email-code-status"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d*"
          maxLength={LENGTH}
          value={code}
          readOnly={verifying} // not disabled: that would drop focus and the phone keyboard
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
        />
        <div className="grid grid-cols-6 gap-2 sm:gap-2.5" aria-hidden="true">
          {Array.from({ length: LENGTH }, (_, i) => {
            const digit = code[i] ?? "";
            const isActive = focused && !verifying && i === activeIndex;
            return (
              <div
                key={i}
                className={[
                  "relative flex aspect-[4/5] items-center justify-center rounded-xl border bg-white text-2xl font-semibold tabular-nums text-neutral-900",
                  "transition-[border-color,box-shadow,background-color] duration-150 ease-out",
                  error
                    ? "border-red-300 bg-red-50/40"
                    : isActive
                      ? "border-neutral-900 shadow-[0_0_0_3px_rgba(23,23,23,0.08)]"
                      : digit
                        ? "border-neutral-300"
                        : "border-neutral-200",
                  // Gap after the third box mirrors the "123 456" in the email.
                  i === 3 ? "ml-1.5 sm:ml-2" : "",
                ].join(" ")}
              >
                {digit ? (
                  <motion.span
                    key={digit + i}
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.6, y: 4 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={
                      reduceMotion
                        ? { duration: 0.12 }
                        : { type: "spring", bounce: 0, duration: 0.28 }
                    }
                  >
                    {digit}
                  </motion.span>
                ) : isActive ? (
                  <span className="h-7 w-[2px] animate-caret-blink motion-reduce:animate-none rounded-full bg-neutral-900" />
                ) : null}
              </div>
            );
          })}
        </div>
      </motion.div>

      <div
        id="email-code-status"
        aria-live="polite"
        className="mt-4 min-h-[1.25rem] text-sm"
      >
        {verifying ? (
          <span className="inline-flex items-center gap-2 text-neutral-500">
            <svg
              className="h-4 w-4 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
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
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Checking…
          </span>
        ) : error ? (
          <span className="text-red-600">{error}</span>
        ) : notice ? (
          <span className="text-neutral-500">{notice}</span>
        ) : null}
      </div>

      <div className="mt-6 flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={onBack}
          disabled={verifying}
          className="-mx-2 inline-flex items-center gap-1 rounded-full px-2 py-2 font-medium text-neutral-500 transition-[color,transform] duration-100 hover:text-neutral-900 active:scale-[0.96] disabled:opacity-50"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M12.79 5.23a.75.75 0 0 1-.02 1.06L8.83 10l3.94 3.71a.75.75 0 1 1-1.04 1.08l-4.5-4.25a.75.75 0 0 1 0-1.08l4.5-4.25a.75.75 0 0 1 1.06.02Z"
              clipRule="evenodd"
            />
          </svg>
          Change email
        </button>
        <button
          type="button"
          onClick={handleResend}
          disabled={secondsLeft > 0 || verifying}
          className="-mx-2 rounded-full px-2 py-2 font-medium text-neutral-900 tabular-nums transition-[color,transform] duration-100 hover:underline active:scale-[0.96] disabled:text-neutral-400 disabled:no-underline disabled:active:scale-100"
        >
          {secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend code"}
        </button>
      </div>

      <p className="mt-8 text-xs leading-relaxed text-neutral-400">
        Can&apos;t find it? Check your spam or promotions folder.
      </p>
    </div>
  );
}
