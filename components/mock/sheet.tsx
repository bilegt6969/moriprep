"use client";

import "@/components/mp/mp.css";
import { useDialogFocus } from "@/hooks/use-dialog-focus";
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "framer-motion";
import { useRef, type ReactNode } from "react";

const SPRING = { type: "spring", bounce: 0, duration: 0.4 } as const;

/** Where a flick would come to rest, as scrolling does. */
const project = (velocity: number, rate = 0.99) => ((velocity / 1000) * rate) / (1 - rate);

/**
 * A sheet from the bottom edge. Drag its top down to close it: it follows the
 * finger, resists upward, and a short flick is enough.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  useDialogFocus(open, panel, onClose);

  const release = (_: unknown, info: PanInfo) => {
    const height = panel.current?.offsetHeight ?? 400;
    if (info.offset.y + project(info.velocity.y) > height / 2) onClose();
  };
  const away = reduce ? { opacity: 0 } : { y: "110%" };

  return (
    <AnimatePresence>
      {open && (
        <div className="mp pointer-events-none fixed inset-0 z-50 flex items-end justify-center font-sans sm:p-4">
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-black/30"
            initial={{ opacity: 0 }}
            // Taps reach the page again as soon as the sheet starts to leave.
            animate={{ opacity: 1, pointerEvents: "auto" }}
            exit={{ opacity: 0, pointerEvents: "none" }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            className="relative flex max-h-[85dvh] w-full max-w-[600px] flex-col rounded-t-[28px] bg-white shadow-[0_24px_80px_-12px_rgba(0,0,0,0.35)] sm:rounded-[28px]"
            initial={away}
            animate={{ ...(reduce ? { opacity: 1 } : { y: 0 }), pointerEvents: "auto" }}
            exit={{ ...away, pointerEvents: "none" }}
            transition={reduce ? { duration: 0.2 } : SPRING}
            drag={reduce ? false : "y"}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.06, bottom: 1 }}
            onDragEnd={release}
          >
            <div
              className="shrink-0 cursor-grab touch-none px-6 pb-4 pt-2.5 active:cursor-grabbing"
              onPointerDown={(e) => {
                if (!(e.target as HTMLElement).closest("button")) drag.start(e);
              }}
            >
              <div aria-hidden="true" className="mx-auto mb-3 h-[5px] w-9 rounded-full bg-black/15" />
              <div className="flex items-center justify-between gap-4">
                <h2 className="mp-h2 !text-[24px]">{title}</h2>
                <button type="button" onClick={onClose} className="mp-btn mp-btn--soft mp-btn--sm mp-press">
                  Done
                </button>
              </div>
            </div>
            <div className="overflow-y-auto overscroll-contain px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
