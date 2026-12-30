"use client";

import "./mp.css";
import { useDialogFocus } from "@/hooks/use-dialog-focus";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** How much of the bottom of the screen the phone keyboard covers. */
function useKeyboardInset(open: boolean) {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv) return;
    // Pinch zoom also shrinks the visual viewport; only a keyboard counts.
    const update = () =>
      setInset(vv.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      setInset(0);
    };
  }, [open]);
  return inset;
}

/**
 * One small task in a dialog over the page. Escape, the X or a click outside
 * closes it, unless `busy`.
 */
export function MpDialog({
  open,
  onClose,
  title,
  busy = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  busy?: boolean;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const close = () => {
    if (!busy) onClose();
  };
  useDialogFocus(open && mounted, panel, close);
  const inset = useKeyboardInset(open);

  if (!mounted) return null;
  const away = reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 };

  // In <body>, so no transformed ancestor can trap it.
  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="mp pointer-events-none fixed inset-0 z-[100] flex items-center justify-center p-4 font-sans antialiased"
          style={{ paddingBottom: inset ? inset + 16 : "max(16px, env(safe-area-inset-bottom))" }}
        >
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, pointerEvents: "auto" }}
            exit={{ opacity: 0, pointerEvents: "none" }}
            transition={{ duration: 0.2 }}
            onClick={close}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="relative flex max-h-full w-full max-w-[440px] flex-col overflow-hidden rounded-[20px] bg-white outline-none"
            initial={away}
            animate={{ opacity: 1, y: 0, scale: 1, pointerEvents: "auto" }}
            exit={{ ...away, pointerEvents: "none" }}
            transition={reduce ? { duration: 0.15 } : { type: "spring", bounce: 0, duration: 0.3 }}
          >
            <div className="flex shrink-0 items-center justify-between gap-4 pl-6 pr-4 pt-4">
              <h2 id={titleId} className="text-[19px] font-semibold tracking-[-0.025em]">
                {title}
              </h2>
              {/* Last in the tab order, so focus starts on the task itself. */}
              <span className="h-11 w-11 shrink-0" />
            </div>
            <div className="overflow-y-auto overscroll-contain px-6 pb-6 pt-2">{children}</div>
            <button
              type="button"
              aria-label="Close"
              onClick={close}
              disabled={busy}
              className="mp-press group absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full outline-none disabled:opacity-40"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--mp-panel)] text-[var(--mp-muted)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--mp-blue)]">
                <X className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
              </span>
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
