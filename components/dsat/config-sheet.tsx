"use client";

/*
 * Shared shell for the practice setup panels: a centered dialog on desktop
 * and a swipe-to-dismiss bottom sheet on phones, plus the small controls the
 * panels are built from. Keeps the Reading & Writing, Math and "Both" setups
 * looking and behaving the same.
 */
import "components/mp/mp.css";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import { ArrowRight, Check, Loader2, Minus, RotateCcw, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

const MOBILE_QUERY = "(max-width: 639px)";

export function useIsMobile() {
  // Read after mount (no hydration mismatch). Every animation state sets the
  // same properties, so switching variants mid-flight still settles cleanly.
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const on = () => setMobile(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return mobile;
}

export function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value];
}

export function ConfigSheet({
  isOpen,
  onClose,
  eyebrow,
  eyebrowColor,
  title,
  children,
  footer,
}: {
  isOpen: boolean;
  onClose: () => void;
  eyebrow: string;
  eyebrowColor: string;
  title: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const mobile = useIsMobile();
  const reduce = useReducedMotion();
  const drag = useDragControls();

  // Open/close housekeeping: focus, Escape, Tab trap, scroll lock.
  useEffect(() => {
    if (!isOpen) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    const t = window.setTimeout(() => panelRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panelRef.current) {
        const f = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])',
        );
        if (!f.length) return;
        const first = f[0]!;
        const last = f[f.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      returnFocus.current?.focus?.();
    };
  }, [isOpen, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  const sheet = mobile
    ? {
        initial: reduce ? { opacity: 0 } : { opacity: 1, scale: 1, y: "100%" },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: reduce ? { opacity: 0 } : { opacity: 1, y: "100%" },
        transition: { type: "spring" as const, bounce: 0, duration: 0.42 },
      }
    : {
        initial: reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 },
        transition: { type: "spring" as const, bounce: 0, duration: 0.35 },
      };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="mp fixed inset-0 z-50 font-sans antialiased">
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/35 backdrop-blur-[6px]"
          />

          <div className="pointer-events-none absolute inset-0 flex items-end justify-center sm:items-center sm:p-6">
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              {...sheet}
              drag={mobile && !reduce ? "y" : false}
              dragControls={drag}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={onDragEnd}
              className="pointer-events-auto relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-[0_-8px_40px_rgba(0,0,0,0.12)] outline-none sm:max-h-[min(760px,88dvh)] sm:max-w-[640px] sm:rounded-[28px] sm:shadow-[0_24px_80px_-12px_rgba(0,0,0,0.3)]"
            >
              {/* Header (drag handle on phones) */}
              <div
                onPointerDown={(e) => mobile && drag.start(e)}
                className="shrink-0 touch-none px-5 pb-3 pt-2.5 sm:touch-auto sm:px-7 sm:pb-4 sm:pt-6"
              >
                <div
                  aria-hidden="true"
                  className="mx-auto mb-3 h-[5px] w-10 rounded-full bg-black/15 sm:hidden"
                />
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p
                      className="mp-eyebrow mb-1"
                      style={{ color: eyebrowColor }}
                    >
                      {eyebrow}
                    </p>
                    <h2
                      id={titleId}
                      className="text-[24px] font-semibold leading-tight tracking-[-0.025em] text-[var(--mp-ink)] sm:text-[28px]"
                    >
                      {title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="mp-press grid size-9 shrink-0 place-items-center rounded-full bg-[var(--mp-panel)] text-[var(--mp-muted)] outline-none transition-colors hover:text-[var(--mp-ink)] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
                  >
                    <X className="size-[18px]" strokeWidth={2.4} />
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 sm:px-7">
                {children}
              </div>

              <div className="shrink-0 border-t border-[var(--mp-line)] bg-white/90 px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-4 backdrop-blur-xl sm:px-7 sm:pb-5">
                {footer}
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Footer row: a big number with a status line, and the Start button. */
export function SheetFooter({
  value,
  unit,
  dim,
  loading,
  hint,
  isDefault,
  onReset,
  defaultNote = "Everything selected",
  starting,
  canStart,
  onStart,
}: {
  value: string;
  unit: string;
  dim?: boolean;
  loading?: boolean;
  hint: string | null;
  isDefault: boolean;
  onReset: () => void;
  defaultNote?: string;
  starting: boolean;
  canStart: boolean;
  onStart: () => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1" aria-live="polite">
        <p className="flex items-baseline gap-1.5">
          <span
            className={`mp-num text-[26px] transition-opacity duration-200 sm:text-[30px] ${loading ? "opacity-40" : ""}`}
            style={{ color: dim ? "var(--mp-faint)" : "var(--mp-ink)" }}
          >
            {value}
          </span>
          <span className="text-[13.5px] text-[var(--mp-muted)]">{unit}</span>
          {loading && (
            <Loader2
              className="size-3.5 animate-spin self-center text-[var(--mp-faint)]"
              aria-label="Updating"
            />
          )}
        </p>
        <p
          className={`truncate text-[12.5px] ${hint ? "text-[#c2410c]" : "text-[var(--mp-faint)]"}`}
        >
          {hint ??
            (isDefault ? (
              defaultNote
            ) : (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 underline-offset-2 hover:text-[var(--mp-ink)] hover:underline"
              >
                <RotateCcw className="size-3" /> Reset filters
              </button>
            ))}
        </p>
      </div>
      <button
        type="button"
        onClick={onStart}
        disabled={!canStart}
        className="mp-btn mp-btn--ink mp-press shrink-0 disabled:cursor-not-allowed disabled:bg-[#e5e5ea] disabled:text-[#a1a1a8]"
      >
        {starting ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Starting
          </>
        ) : (
          <>
            Start practice <ArrowRight className="size-4" />
          </>
        )}
      </button>
    </div>
  );
}

/** Easy / Medium / Hard multi-select cards. */
export function DifficultyPicker({
  value,
  onChange,
  counts,
  hues,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  counts?: Record<string, number>;
  hues: Record<string, string>;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {["Easy", "Medium", "Hard"].map((d) => {
        const on = value.includes(d);
        const n = counts?.[d];
        return (
          <button
            key={d}
            type="button"
            role="checkbox"
            aria-checked={on}
            onClick={() => onChange(toggleValue(value, d))}
            className={`mp-press relative flex flex-col items-start rounded-2xl px-3.5 py-3 text-left outline-none transition-[background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] ${
              on
                ? "bg-white shadow-[0_0_0_2px_var(--mp-ink)]"
                : "bg-[var(--mp-panel)]"
            }`}
          >
            <span className="flex w-full items-center justify-between">
              <span
                className="size-2.5 rounded-full"
                style={{ background: hues[d] }}
              />
              <Tick on={on} />
            </span>
            <span
              className={`mt-3 text-[15px] font-semibold ${on ? "text-[var(--mp-ink)]" : "text-[var(--mp-muted)]"}`}
            >
              {d}
            </span>
            <span className="text-[12px] tabular-nums text-[var(--mp-faint)]">
              {n != null ? `${n.toLocaleString()} qs` : "\u00a0"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** One row with a tri-state checkbox: used for domain lists. */
export function CheckRow({
  state,
  color,
  label,
  sub,
  onToggle,
  trailing,
}: {
  state: boolean | "mixed";
  color: string;
  label: string;
  sub?: string;
  onToggle: () => void;
  trailing?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-1 pr-2">
      <button
        type="button"
        role="checkbox"
        aria-checked={state}
        onClick={onToggle}
        className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4 text-left outline-none focus-visible:bg-white/70"
      >
        <Box state={state} color={color} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold text-[var(--mp-ink)]">
            {label}
          </span>
          {sub && (
            <span className="block text-[12.5px] text-[var(--mp-muted)]">
              {sub}
            </span>
          )}
        </span>
      </button>
      {trailing}
    </div>
  );
}

export function Section({
  title,
  note,
  action,
  children,
}: {
  title: string;
  note?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="pt-5 first:pt-1">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <h3 className="text-[13px] font-semibold text-[var(--mp-ink)]">
          {title}
          {note && (
            <span className="ml-2 font-normal text-[var(--mp-faint)]">
              {note}
            </span>
          )}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function TextBtn({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-full px-2.5 py-1 text-[12.5px] font-semibold text-[var(--mp-blue)] outline-none transition-colors hover:bg-[var(--mp-blue-t)] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] disabled:text-[var(--mp-faint)] disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

export function Tick({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-5 place-items-center rounded-full transition-colors ${on ? "bg-[var(--mp-ink)] text-white" : "shadow-[inset_0_0_0_1.5px_#c7c7cc]"}`}
    >
      {on && <Check className="size-3" strokeWidth={3.5} />}
    </span>
  );
}

export function Box({
  state,
  color,
}: {
  state: boolean | "mixed";
  color: string;
}) {
  return (
    <span
      aria-hidden="true"
      className="grid size-[22px] shrink-0 place-items-center rounded-[7px] transition-colors"
      style={
        state
          ? { background: color, color: "#fff" }
          : { boxShadow: "inset 0 0 0 1.5px #c7c7cc", background: "#fff" }
      }
    >
      {state === true && <Check className="size-3.5" strokeWidth={3.5} />}
      {state === "mixed" && <Minus className="size-3.5" strokeWidth={3.5} />}
    </span>
  );
}

/** Single-select segmented control that wraps nicely on small screens. */
export function Seg({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const id = useId();
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
      <span
        id={id}
        className="w-20 shrink-0 text-[13px] text-[var(--mp-muted)]"
      >
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className="grid flex-1 grid-cols-3 rounded-full bg-[var(--mp-panel)] p-[3px]"
      >
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.value)}
              className={`relative h-9 rounded-full px-2 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] ${on ? "text-[var(--mp-ink)]" : "text-[var(--mp-muted)]"}`}
            >
              {on && (
                <motion.span
                  layoutId={`seg-${id}`}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { type: "spring", bounce: 0, duration: 0.35 }
                  }
                  className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06),0_2px_8px_-2px_rgba(0,0,0,0.1)]"
                />
              )}
              <span className="relative">{o.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
