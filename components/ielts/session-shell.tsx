"use client";

import { X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The frame every IELTS paper sits in, matching a Question Rush session:
 * a sticky bar with the way out, where you are and the clock; an optional
 * progress row under it; the paper; and an action bar along the bottom.
 */
export function SessionShell({
  backHref,
  title,
  where,
  chips,
  progress,
  footer,
  fill = false,
  children,
}: {
  backHref: string;
  title: string;
  /** Muted text after the title, like "Passage 1 of 3". */
  where?: string;
  chips?: ReactNode;
  progress?: ReactNode;
  footer?: ReactNode;
  /** On large screens, fit the paper to the window and scroll inside it. */
  fill?: boolean;
  children: ReactNode;
}) {
  return (
    <main
      className={`mp flex min-h-dvh flex-col bg-[#fbfbfc] font-sans antialiased ${
        fill ? "lg:h-dvh lg:overflow-hidden" : ""
      }`}
    >
      <header className="sticky top-0 z-30 shrink-0 border-b border-[var(--mp-line)] bg-white/85 px-4 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3">
          <Link
            href={backHref}
            aria-label="Leave the test. Your answers are saved."
            title="Your answers are saved"
            className="mp-press grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--mp-panel)] text-[var(--mp-muted)] outline-none hover:text-[var(--mp-ink)] focus-visible:ring-2 focus-visible:ring-[var(--mp-ink)]"
          >
            <X className="h-4 w-4" />
          </Link>
          <p className="min-w-0 flex-1 truncate text-[15px] font-semibold tracking-[-0.015em]">
            {title}
            {where && (
              <span className="ml-2 font-medium text-[var(--mp-muted)]">{where}</span>
            )}
          </p>
          {chips}
        </div>
        {progress && <div className="mx-auto max-w-[1400px] pb-2">{progress}</div>}
      </header>

      <div className="flex min-h-0 flex-1 flex-col px-4 pb-6 pt-5 sm:px-6">
        <div className="mx-auto flex min-h-0 w-full max-w-[1400px] flex-1 flex-col">
          {children}
        </div>
      </div>

      {footer && (
        <footer
          className="sticky bottom-0 z-30 shrink-0 border-t border-[var(--mp-line)] bg-white/90 px-4 backdrop-blur-xl sm:px-6"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <div className="mx-auto flex h-[68px] max-w-[1400px] items-center gap-2 sm:gap-3">
            {footer}
          </div>
        </footer>
      )}
    </main>
  );
}

/** A round icon button for the action bar, like Question Rush's back arrow. */
export function RoundButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="mp-press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--mp-panel)] text-[var(--mp-ink)] outline-none transition-opacity hover:bg-[#ececef] focus-visible:ring-2 focus-visible:ring-[var(--mp-ink)] disabled:opacity-35"
    >
      {children}
    </button>
  );
}
