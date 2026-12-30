"use client";

/**
 * The practice interface from /question-rush/rw as a reusable frame: header
 * with the clock, passage and question side by side, grey tool pill, and the
 * bottom bar. Keep it in step with that page, which is the reference.
 */

import { Bookmark, ChevronDown, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";

export const FOOTER_BUTTON =
  "flex items-center justify-center gap-1.5 px-5 py-1.5 bg-white border-2 border-gray-300 text-gray-700 hover:text-black hover:border-gray-400 hover:bg-gray-50 rounded-full text-sm font-bold disabled:opacity-50 transition-colors max-sm:h-10";

const NAV_TONE = {
  current: "bg-black text-white",
  right: "bg-green-500 text-white hover:bg-green-600",
  wrong: "bg-red-500 text-white hover:bg-red-600",
  answered: "bg-gray-700 text-white hover:bg-gray-800",
  idle: "bg-gray-100 text-gray-700 hover:bg-gray-200",
} as const;

export type NavItem = {
  key: string | number;
  tone: keyof typeof NAV_TONE;
  marked?: boolean;
  disabled?: boolean;
  label: string;
};

export function SessionFrame({
  title,
  onBack,
  backLabel = "Go back",
  time,
  timeLow = false,
  headerRight,
  passage,
  index,
  heading,
  marked,
  onToggleMark,
  crossOut,
  onToggleCrossOut,
  nav,
  navTitle,
  onNavigate,
  onPrevious,
  previousDisabled,
  onNext,
  nextLabel = "Next",
  nextDisabled,
  footerRight,
  children,
}: {
  title: string;
  onBack: () => void;
  backLabel?: string;
  /** Clock text; leave out for an untimed session. */
  time?: string;
  timeLow?: boolean;
  headerRight?: ReactNode;
  /** Reading material. Without it the question takes the full width. */
  passage?: ReactNode;
  index: number;
  heading?: Ref<HTMLHeadingElement>;
  marked?: boolean;
  onToggleMark?: () => void;
  crossOut?: boolean;
  onToggleCrossOut?: () => void;
  nav: NavItem[];
  navTitle: string;
  onNavigate: (index: number) => void;
  onPrevious: () => void;
  previousDisabled?: boolean;
  onNext: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  footerRight?: ReactNode;
  children: ReactNode;
}) {
  const [timeHidden, setTimeHidden] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const footer = useRef<HTMLElement>(null);
  const navButton = useRef<HTMLButtonElement>(null);

  // The question list closes on Escape and on a press anywhere else.
  useEffect(() => {
    if (!navOpen) return;
    const down = (e: PointerEvent) => {
      if (!footer.current?.contains(e.target as Node)) setNavOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setNavOpen(false);
      navButton.current?.focus();
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [navOpen]);

  return (
    <div className="flex flex-col min-h-dvh md:h-dvh max-w-[1920px] mx-auto bg-white font-sans text-gray-900 md:overflow-hidden relative max-sm:pb-[calc(60px+env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between gap-2 px-4 sm:px-6 py-2.5 shrink-0 bg-white z-40 border-b-2 border-gray-200 sm:min-h-[92px] max-md:sticky max-md:top-0 max-sm:gap-1 max-sm:px-2 max-sm:py-1.5 max-sm:bg-white/90 max-sm:backdrop-blur-xl">
        <div className="flex flex-1 items-center gap-6 min-w-0 max-sm:gap-0.5">
          <button
            type="button"
            onClick={onBack}
            aria-label={backLabel}
            className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-black transition-colors max-sm:size-10 max-sm:justify-center max-sm:rounded-full max-sm:active:bg-gray-100"
          >
            <ChevronLeft strokeWidth={2} className="size-4 max-sm:size-[18px]" />
            <span className="max-sm:hidden">{backLabel}</span>
          </button>
          <span className="truncate text-sm font-medium text-gray-500">{title}</span>
        </div>

        {time !== undefined && (
          <div className="flex flex-col items-center justify-center max-sm:flex-row">
            <button
              type="button"
              onClick={() => setTimeHidden(!timeHidden)}
              aria-label={timeHidden ? "Show the time" : `Time ${time}. Hide the time`}
              className={`text-[20px] font-bold tracking-wide tabular-nums mb-1.5 h-7 flex items-center max-sm:mb-0 max-sm:h-10 max-sm:px-1.5 max-sm:text-[16px] ${timeLow ? "text-red-600" : "text-black"}`}
            >
              {timeHidden ? <Clock size={20} className="text-gray-400" /> : time}
            </button>
            <button
              type="button"
              aria-hidden="true"
              tabIndex={-1}
              onClick={() => setTimeHidden(!timeHidden)}
              className="px-3 py-0.5 border border-gray-200 rounded-full text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors max-sm:hidden"
            >
              {timeHidden ? "Show" : "Hide"}
            </button>
          </div>
        )}

        <div className="flex flex-1 items-center justify-end gap-3 max-sm:flex-none">{headerRight}</div>
      </header>

      <main className="flex flex-col md:flex-row flex-1 min-h-0 md:overflow-hidden">
        {passage && (
          <div className="passage-content w-full md:w-1/2 p-6 sm:p-8 md:p-10 md:overflow-y-auto border-b md:border-b-0 md:border-r-2 border-gray-200">
            <div className="max-w-3xl text-[17px] sm:text-[19px] leading-[1.7] text-[#1C1C1E] font-serif">{passage}</div>
          </div>
        )}
        <div className={`w-full md:overflow-y-auto ${passage ? "md:w-1/2" : ""}`}>
          <div className="px-5 md:px-8 py-3 bg-white sticky top-0 z-10 max-md:static">
            <div className={`${passage ? "" : "max-w-3xl mx-auto"} flex items-center justify-between gap-2 bg-gray-100 border-2 border-gray-200 rounded-full px-2 py-1.5`}>
              <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                <h1
                  ref={heading}
                  tabIndex={-1}
                  aria-label={`Question ${index + 1} of ${nav.length}`}
                  className="bg-black text-white w-8 h-8 rounded-full text-[15px] font-bold flex items-center justify-center shrink-0 outline-none"
                >
                  {index + 1}
                </h1>
                {onToggleMark && (
                  <button
                    type="button"
                    aria-label="Mark for Review"
                    aria-pressed={marked}
                    onClick={onToggleMark}
                    className={`flex items-center gap-2 text-sm font-semibold transition-colors px-3 py-1.5 rounded-full border-2 whitespace-nowrap ${marked ? "bg-gray-900 border-gray-900 text-white" : "border-transparent text-gray-700 hover:border-gray-300 hover:bg-gray-200"}`}
                  >
                    <Bookmark size={16} strokeWidth={2.5} className={marked ? "text-white fill-white shrink-0" : "text-gray-600 shrink-0"} />
                    <span className="hidden sm:inline">Mark for Review</span>
                  </button>
                )}
              </div>
              {onToggleCrossOut && (
                <button
                  type="button"
                  aria-label="Cross out answers"
                  aria-pressed={crossOut}
                  onClick={onToggleCrossOut}
                  className={`w-9 h-9 rounded-full flex items-center justify-center relative border-2 transition-colors ${crossOut ? "bg-sky-400 border-sky-500 text-white" : "border-transparent text-gray-900 hover:border-gray-300 hover:bg-gray-200"}`}
                >
                  <span className="font-sans font-bold text-xs">S</span>
                  <span className="absolute w-[16px] h-[1.5px] bg-current -rotate-45" />
                </button>
              )}
            </div>
          </div>
          <div className="p-5 sm:p-6 md:p-8">
            <div className={`max-w-3xl ${passage ? "" : "mx-auto"}`}>{children}</div>
          </div>
        </div>
      </main>

      <footer
        ref={footer}
        className="flex items-center justify-between gap-2 px-4 sm:px-6 py-2.5 sm:py-3 border-t-2 border-gray-200 shrink-0 bg-white z-50 relative max-md:sticky max-md:bottom-0 max-sm:fixed max-sm:inset-x-0 max-sm:px-3 max-sm:pt-2 max-sm:pb-[max(8px,env(safe-area-inset-bottom))]"
      >
        <button
          ref={navButton}
          type="button"
          aria-expanded={navOpen}
          aria-label={`Question ${index + 1} of ${nav.length}. All questions`}
          onClick={() => setNavOpen(!navOpen)}
          className="flex items-center gap-2 text-white bg-black px-4 py-2 rounded-full text-sm font-semibold tabular-nums whitespace-nowrap transition-colors hover:bg-gray-800 max-sm:h-10 max-sm:gap-1 max-sm:px-3.5"
        >
          {index + 1} of {nav.length}
          <ChevronDown size={16} strokeWidth={2.5} className={navOpen ? "rotate-180" : ""} />
        </button>

        <div className="flex items-center gap-2 sm:gap-3 max-sm:gap-1.5">
          {footerRight}
          <button type="button" aria-label="Previous" onClick={onPrevious} disabled={previousDisabled} className={`${FOOTER_BUTTON} max-sm:w-10 max-sm:px-0`}>
            <ChevronLeft size={18} strokeWidth={2.5} className="sm:hidden" />
            <span className="max-sm:hidden">Previous</span>
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={nextDisabled}
            className={`${FOOTER_BUTTON} whitespace-nowrap max-sm:gap-1 max-sm:border-black max-sm:bg-black max-sm:text-white max-sm:hover:bg-gray-800 max-sm:hover:text-white`}
          >
            {nextLabel}
            <ChevronRight size={18} strokeWidth={2.5} className="sm:hidden -mr-1" />
          </button>
        </div>

        {navOpen && (
          <div className="absolute bottom-full mb-3 left-4 sm:left-6 max-sm:right-4 sm:w-[600px] max-w-[calc(100vw-2rem)] max-h-[60dvh] overflow-y-auto bg-white rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.15)] border border-gray-200 p-6">
            <h2 className="font-bold text-gray-900 mb-4">{navTitle}</h2>
            <ol className="grid grid-cols-6 sm:grid-cols-10 gap-2">
              {nav.map((n, i) => (
                <li key={n.key}>
                  <button
                    type="button"
                    disabled={n.disabled}
                    aria-current={i === index ? "step" : undefined}
                    aria-label={n.label}
                    onClick={() => {
                      setNavOpen(false);
                      onNavigate(i);
                    }}
                    className={`relative w-full h-10 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center disabled:opacity-40 ${NAV_TONE[n.tone]} ${i === index ? "ring-2 ring-black ring-offset-2" : ""}`}
                  >
                    {i + 1}
                    {n.marked && <Bookmark size={12} className="absolute -top-1 -right-1 text-yellow-500 fill-yellow-500" />}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
      </footer>
    </div>
  );
}
