import { cn } from "lib/cn";
import type { ReactNode } from "react";

/**
 * A CSS-only phone. The screen is real DOM, so whatever is inside it can be
 * interactive. Height is fixed so tiles can crop it at the bottom, the way
 * product mockups bleed off the edge of their tile.
 */
export function PhoneFrame({
  children,
  className,
  label,
}: {
  children: ReactNode;
  className?: string;
  /** Accessible name for the demo inside the phone. */
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "relative w-[15.25rem] rounded-[2.75rem] bg-[#1c1c1e] p-[0.4rem]",
        "shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08),0_2px_4px_rgba(0,0,0,0.06),0_28px_56px_-20px_rgba(0,0,0,0.32)]",
        className,
      )}
    >
      <div className="relative h-[31rem] overflow-hidden rounded-[2.35rem] bg-white">
        {/* Status bar */}
        <div
          aria-hidden="true"
          className="relative z-20 flex h-11 items-center justify-between px-6 pt-0.5 text-[0.75rem] font-semibold tabular-nums tracking-[-0.01em] text-[#121212]"
        >
          <span>9:41</span>
          <span className="flex items-center gap-1">
            <svg width="16" height="10" viewBox="0 0 16 10" fill="currentColor">
              <rect x="0" y="6.5" width="3" height="3.5" rx="0.8" />
              <rect x="4.3" y="4.5" width="3" height="5.5" rx="0.8" />
              <rect x="8.6" y="2.3" width="3" height="7.7" rx="0.8" />
              <rect x="12.9" y="0" width="3" height="10" rx="0.8" />
            </svg>
            <svg width="22" height="11" viewBox="0 0 22 11" fill="none">
              <rect
                x="0.5"
                y="0.5"
                width="18.5"
                height="10"
                rx="2.6"
                stroke="currentColor"
                opacity="0.4"
              />
              <rect x="2" y="2" width="13" height="7" rx="1.5" fill="currentColor" />
              <path d="M20.5 3.8v3.4c.7-.3 1.1-1 1.1-1.7s-.4-1.4-1.1-1.7Z" fill="currentColor" opacity="0.45" />
            </svg>
          </span>
        </div>
        {/* Dynamic Island */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-[0.55rem] z-30 h-[1.45rem] w-[5.25rem] -translate-x-1/2 rounded-full bg-black"
        />
        <div className="relative h-[calc(100%-2.75rem)]">{children}</div>
      </div>
    </div>
  );
}

/**
 * Warm grey tile that crops a phone at the bottom with a soft fade, so the
 * device reads as rising out of the surface.
 */
export function PhoneTile({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative h-[28.5rem] overflow-hidden rounded-[1.5rem] bg-[#f6f5f3]",
        className,
      )}
    >
      <div className="absolute left-1/2 top-7 -translate-x-1/2">
        {children}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-[#f6f5f3] to-transparent"
      />
    </div>
  );
}
