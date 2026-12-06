"use client";

import {
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { Check, RotateCw } from "lucide-react";
import { useRef, useState } from "react";

const PROMISES = [
  "Free, permanently",
  "No ads",
  "No paywalls",
  "No hidden fees",
  "Official questions",
  "Built by Bytecode",
];

const INCLUDED = [
  "Question bank",
  "Practice tests",
  "Lessons",
  "Analytics",
  "Prep books",
  "Vocabulary",
];

/**
 * An all-access student pass. Tilts toward a mouse pointer on a soft spring
 * (decorative, so a spring and not 1:1), catches light as it tilts, and
 * flips to its back on tap.
 */
function Pass() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-120px" });
  const reduce = !!useReducedMotion();
  const [flipped, setFlipped] = useState(false);

  // Pointer position over the card, -0.5 … 0.5 on each axis.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spring = { stiffness: 170, damping: 20, mass: 0.6 };
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [9, -9]), spring);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-11, 11]), spring);
  const sheenX = useSpring(useTransform(px, [-0.5, 0.5], [20, 80]), spring);
  const sheen = useMotionTemplate`radial-gradient(120% 90% at ${sheenX}% 0%, rgba(255,255,255,0.75), rgba(255,255,255,0) 55%)`;

  const track = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const reset = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <div
      ref={ref}
      className="relative grid place-items-center overflow-hidden rounded-[1.75rem] bg-[#f6f5f3] px-6 py-16 sm:py-20"
    >
      <div
        className="w-full max-w-[23.5rem] [perspective:1100px]"
        onPointerMove={track}
        onPointerLeave={reset}
      >
        <motion.div style={reduce ? undefined : { rotateX, rotateY }} className="[transform-style:preserve-3d]">
          <motion.button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            aria-pressed={flipped}
            aria-label={flipped ? "Show the front of the pass" : "Flip the pass to see what's included"}
            className="lp-pass"
            initial={reduce ? false : { opacity: 0, y: 28, rotateY: -28 }}
            animate={inView || reduce ? { opacity: 1, y: 0, rotateY: flipped ? 180 : 0 } : undefined}
            transition={
              reduce
                ? { duration: 0 }
                : { type: "spring", bounce: 0.12, duration: 0.8 }
            }
          >
            {/* Front */}
            <span className="lp-pass__face">
              <motion.span aria-hidden="true" className="lp-pass__sheen" style={{ backgroundImage: sheen }} />
              <span className="flex items-start justify-between">
                <span className="text-[0.9375rem] font-semibold tracking-[-0.02em] text-[#121212]">Mori Prep</span>
                <span className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[#a8a5a2]">
                  Student
                </span>
              </span>
              <span className="lp-pass__foil" aria-hidden="true" />
              <span className="mt-auto flex items-baseline gap-2">
                <span className="text-[3.5rem] font-semibold leading-none tracking-[-0.05em] text-[#121212]">₮0</span>
                <span className="text-[0.9375rem] font-medium tracking-[-0.01em] text-[#8a8580]">forever</span>
              </span>
              <span className="mt-4 flex items-end justify-between text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-[#a8a5a2]">
                <span>All access</span>
                <span className="tabular-nums">No. 0001</span>
              </span>
            </span>

            {/* Back */}
            <span className="lp-pass__face lp-pass__face--back">
              <span className="text-[0.9375rem] font-semibold tracking-[-0.02em] text-[#121212]">
                Everything included
              </span>
              <span className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                {INCLUDED.map((item) => (
                  <span key={item} className="flex items-center gap-2 text-[0.8125rem] text-[#343433]">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#0a7cff]" strokeWidth={2.6} aria-hidden="true" />
                    {item}
                  </span>
                ))}
              </span>
              <span className="mt-auto text-[0.6875rem] leading-[1.45] text-[#8a8580]">
                Covered by Bytecode, a non-profit initiative.
              </span>
            </span>
          </motion.button>
        </motion.div>
      </div>
      <p className="mt-7 flex items-center gap-1.5 text-[0.8125rem] text-[#8a8580]" aria-hidden="true">
        <RotateCw className="h-3.5 w-3.5" strokeWidth={2.2} />
        {flipped ? "Tap to turn it back" : "Tap the pass to see what's included"}
      </p>
    </div>
  );
}

export function ZeroCost() {
  return (
    <section className="lp-container" aria-labelledby="zero-heading">
      <div className="lp-section lp-hairline grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-16 lg:gap-24">
        <div className="order-2 md:order-1">
          <Pass />
        </div>

        <div className="order-1 md:order-2">
          <h2 id="zero-heading" className="lp-title">
            Zero paywalls.
            <br />
            Total focus.
          </h2>
          <p className="lp-lede mt-5">
            Mori Prep is free forever under Bytecode. No locked modules, no
            trial that runs out, no ads between questions. Just the work.
          </p>
          <ul className="mt-8 grid max-w-md grid-cols-2 gap-x-6 gap-y-3.5">
            {PROMISES.map((p) => (
              <li key={p} className="flex items-start gap-3">
                <svg
                  width="16"
                  height="13"
                  viewBox="0 0 18 14"
                  fill="none"
                  aria-hidden="true"
                  className="mt-[0.35rem] shrink-0 text-[#0a7cff]"
                >
                  <path
                    d="M1 6.76191L6.33333 12L17 1"
                    stroke="currentColor"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="text-[0.9375rem] font-medium leading-[1.5] tracking-[-0.01em] text-[#121212] sm:text-[1.0625rem]">
                  {p}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
