"use client";
import "components/mp/mp.css";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Clock3,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useReducedMotion } from "hooks/use-reduced-motion";
import type { IeltsModule, IeltsVolume } from "@/types/ielts";

const ease = [0.22, 1, 0.36, 1] as const;
const spring = {
  type: "spring",
  stiffness: 320,
  damping: 30,
  mass: 0.8,
} as const;

const coverThemes = [
  { background: "#174A78", ink: "#F4D36A", line: "#FFFFFF" },
  { background: "#B64E3E", ink: "#F1DCA8", line: "#FFFFFF" },
  { background: "#D8BC55", ink: "#1E2A35", line: "#B44738" },
  { background: "#456A64", ink: "#F1CE65", line: "#FFFFFF" },
  { background: "#594B72", ink: "#EAD9A1", line: "#FFFFFF" },
  { background: "#A96A55", ink: "#F5E6C9", line: "#25384A" },
  { background: "#31566F", ink: "#E4C56A", line: "#FFFFFF" },
  { background: "#7C6A43", ink: "#F2DFA9", line: "#FFFFFF" },
  { background: "#B9A143", ink: "#2D4B62", line: "#FFFFFF" },
  { background: "#7B3F47", ink: "#E6C98C", line: "#FFFFFF" },
];

const themeFor = (volume: number) =>
  coverThemes[(volume - 1) % coverThemes.length];

const SKILLS: { label: string; module: IeltsModule | null }[] = [
  { label: "Reading", module: "reading" },
  { label: "Listening", module: "listening" },
  { label: "Writing", module: "writing" },
  { label: "Speaking", module: null },
];

function CoverArtwork({
  number,
  theme,
}: {
  number: number;
  theme: (typeof coverThemes)[number];
}) {
  const motif = number % 5;

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ backgroundColor: theme.background }}
    >
      <div className="absolute inset-y-0 left-[7.5%] w-px bg-white/15" />

      {motif === 0 && (
        <svg
          className="absolute bottom-[15%] left-[10%] h-[34%] w-[80%]"
          viewBox="0 0 240 120"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M8 94C42 94 42 28 76 28C110 28 110 94 144 94C178 94 178 28 232 28"
            stroke={theme.line}
            strokeOpacity=".9"
            strokeWidth="2"
          />
          <path
            d="M8 78C42 78 42 12 76 12C110 12 110 78 144 78C178 78 178 12 232 12"
            stroke={theme.ink}
            strokeWidth="2"
          />
          {[76, 144, 210].map((x, i) => (
            <circle
              key={x}
              cx={x}
              cy={i % 2 ? 94 : 28}
              r="3.5"
              fill={theme.line}
            />
          ))}
        </svg>
      )}

      {motif === 1 && (
        <div
          className="absolute bottom-[12%] left-[10%] flex h-[38%] w-[80%] items-end gap-[6%]"
          aria-hidden="true"
        >
          {[68, 92, 54, 78, 44].map((height, i) => (
            <div
              key={i}
              className="w-[14%] rounded-t-full border"
              style={{
                height: `${height}%`,
                borderColor: i % 2 ? theme.ink : theme.line,
                backgroundColor: i % 2 ? `${theme.ink}22` : "transparent",
              }}
            />
          ))}
        </div>
      )}

      {motif === 2 && (
        <div
          className="absolute bottom-[13%] left-[10%] h-[36%] w-[80%]"
          aria-hidden="true"
        >
          <div
            className="absolute bottom-0 left-[12%] h-[72%] w-[76%] rounded-t-[50%] border-2"
            style={{ borderColor: theme.ink }}
          />
          <div
            className="absolute bottom-0 left-[30%] h-[96%] w-[40%] rounded-t-[50%] border"
            style={{ borderColor: theme.line }}
          />
          <div
            className="absolute bottom-[8%] right-[18%] h-3 w-3 rounded-full"
            style={{ backgroundColor: theme.ink }}
          />
        </div>
      )}

      {motif === 3 && (
        <svg
          className="absolute bottom-[13%] left-[10%] h-[36%] w-[80%]"
          viewBox="0 0 240 110"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="12"
            y="16"
            width="216"
            height="78"
            rx="39"
            stroke={theme.line}
            strokeOpacity=".75"
          />
          <rect
            x="42"
            y="32"
            width="156"
            height="46"
            rx="23"
            stroke={theme.ink}
            strokeWidth="2"
          />
          <circle cx="120" cy="55" r="15" fill={theme.ink} />
        </svg>
      )}

      {motif === 4 && (
        <div
          className="absolute bottom-[14%] left-[10%] h-[35%] w-[80%]"
          aria-hidden="true"
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="absolute rounded-full border"
              style={{
                width: `${36 + i * 8}%`,
                height: `${36 + i * 8}%`,
                left: `${50 - (36 + i * 8) / 2}%`,
                bottom: `${-8 + i * 2}%`,
                borderColor: i % 2 ? theme.line : theme.ink,
                opacity: 0.9 - i * 0.08,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** The IELTS shelf: one cover per volume, each opening to its skills. */
export function IeltsLibrary({ volumes: data }: { volumes: IeltsVolume[] }) {
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [selectedVolume, setSelectedVolume] = useState<number | null>(null);

  const volumes = data.map((v) => ({ ...v, theme: themeFor(v.number) }));
  const visibleVolumes = volumes.filter((volume) =>
    `IELTS Volume ${volume.number} ${SKILLS.filter(
      (s) => s.module && volume.modules[s.module],
    )
      .map((s) => s.label)
      .join(" ")}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  return (
    <main className="min-h-screen bg-white px-4 pb-16 pt-8 font-sans antialiased md:px-8 lg:px-12">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.28, ease }}
        className="mx-auto w-full max-w-[1240px]"
      >
        <nav className="mb-5 flex items-center gap-2 text-[13px] font-medium text-[#86868b]">
          <Link
            href="/practice-test"
            className="transition-colors hover:text-[#1d1d1f]"
          >
            Practice tests
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-[#545459]">IELTS</span>
        </nav>

        <header className="mp mb-10 flex flex-col gap-6 md:mb-14 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mp-eyebrow mb-3" style={{ color: "#14b8c4" }}>
              IELTS Academic
            </p>
            <h1 className="mp-display">IELTS, with a plan.</h1>
            <p className="mp-lede mt-4 max-w-[32rem]">
              Choose a volume, then a skill. Reading and Listening are marked
              the moment you submit, with a band estimate. Writing comes with a
              self-check.
            </p>
          </div>

          <label className="group flex h-11 w-full items-center gap-2.5 rounded-full bg-[#f5f5f7] px-4 text-[#86868b] transition-shadow focus-within:ring-2 focus-within:ring-[#14b8c4]/30 md:w-[260px]">
            <Search className="h-4 w-4 shrink-0" strokeWidth={1.8} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search volumes"
              className="min-w-0 flex-1 bg-transparent text-[14px] text-[#1d1d1f] outline-none placeholder:text-[#86868b]"
            />
          </label>
        </header>

        {visibleVolumes.length > 0 ? (
          <section
            aria-label="IELTS Academic volumes"
            className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 md:gap-x-7 md:gap-y-12 lg:grid-cols-4 xl:grid-cols-5"
          >
            {visibleVolumes.map((volume, index) => (
              <motion.article
                key={volume.number}
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.32,
                  delay: reduceMotion ? 0 : Math.min(index * 0.018, 0.18),
                  ease,
                }}
                className="group min-w-0"
              >
                <div>
                  <motion.div
                    animate={
                      selectedVolume === volume.number ? { y: 0 } : undefined
                    }
                  >
                    <button
                      type="button"
                      aria-expanded={selectedVolume === volume.number}
                      aria-controls={`volume-options-${volume.number}`}
                      onClick={() =>
                        setSelectedVolume((current) =>
                          current === volume.number ? null : volume.number,
                        )
                      }
                      className="block w-full rounded-[14px] text-left outline-none focus-visible:ring-2 focus-visible:ring-[#0066CC]/50 focus-visible:ring-offset-4 active:scale-[0.985]"
                    >
                      <motion.div
                        whileHover={reduceMotion ? undefined : { y: -5 }}
                        transition={spring}
                      >
                        <div
                          className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px] transition-shadow duration-300 group-hover:shadow-[0_24px_44px_-24px_rgba(29,29,31,0.42)]"
                          style={{
                            boxShadow:
                              "0 12px 28px -18px rgba(29,29,31,0.38), 0 1px 4px rgba(29,29,31,0.10)",
                          }}
                        >
                          <CoverArtwork
                            number={volume.number}
                            theme={volume.theme}
                          />

                          <div className="absolute left-[10%] top-[8%] text-[9px] font-semibold uppercase tracking-[0.2em] text-white/70 sm:text-[10px]">
                            IELTS
                          </div>

                          <div className="absolute left-[10%] right-[8%] top-[21%]">
                            <p
                              className="text-[9px] font-semibold uppercase tracking-[0.2em]"
                              style={{ color: volume.theme.ink }}
                            >
                              ACADEMIC
                            </p>
                            <p className="mt-2 text-[20px] font-medium leading-[0.95] tracking-[-0.045em] text-white sm:text-[26px] md:text-[28px]">
                              Practice
                              <br />
                              tests
                            </p>
                          </div>

                          <div className="absolute bottom-[7%] left-[10%] right-[8%] flex items-end justify-between">
                            <div className="text-[8px] font-medium leading-[1.35] tracking-[0.14em] text-white/65 sm:text-[9px]">
                              <p>ACADEMIC</p>
                              <p>PRACTICE SERIES</p>
                            </div>
                            <span className="text-[34px] font-medium leading-none tracking-[-0.06em] text-white sm:text-[42px]">
                              {volume.number}
                            </span>
                          </div>

                          <div className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-inset ring-white/10" />
                        </div>

                        <div className="mt-3.5 flex min-w-0 items-center justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="truncate text-[14px] font-medium leading-tight tracking-[-0.015em] text-[#1d1d1f] sm:text-[16px]">
                              IELTS Volume {volume.number}
                            </h2>
                            <p className="mt-1 text-[12px] text-[#86868b]">
                              {SKILLS.filter(
                                (s) => s.module && volume.modules[s.module],
                              )
                                .map((s) => s.label)
                                .join(" · ")}
                            </p>
                          </div>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-[#86868b] transition-transform duration-200 ${
                              selectedVolume === volume.number
                                ? "rotate-180"
                                : ""
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </motion.div>
                    </button>
                  </motion.div>

                  <AnimatePresence initial={false}>
                    {selectedVolume === volume.number && (
                      <motion.div
                        id={`volume-options-${volume.number}`}
                        initial={
                          reduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, height: 0, y: -4 }
                        }
                        animate={{ opacity: 1, height: "auto", y: 0 }}
                        exit={
                          reduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, height: 0, y: -4 }
                        }
                        transition={
                          reduceMotion
                            ? { duration: 0.15 }
                            : { duration: 0.22, ease: [0.32, 0.72, 0, 1] }
                        }
                        className="overflow-hidden"
                      >
                        <div className="mt-3 overflow-hidden rounded-2xl bg-[#f5f5f7] p-1.5">
                          {SKILLS.map((skill) =>
                            skill.module && volume.modules[skill.module] > 0 ? (
                              <Link
                                key={skill.label}
                                href={`/ielts/${skill.module}/${volume.number}`}
                                className="group/skill flex min-h-11 items-center justify-between rounded-xl bg-white px-3 text-[13px] font-medium text-[#1d1d1f] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-white/80 active:scale-[0.99]"
                              >
                                {skill.label}
                                <ArrowRight className="h-3.5 w-3.5 text-[#0066CC] transition-transform duration-200 group-hover/skill:translate-x-0.5" />
                              </Link>
                            ) : (
                              <div
                                key={skill.label}
                                className="flex min-h-11 items-center justify-between rounded-xl px-3 text-[13px] font-medium text-[#86868b]"
                                aria-disabled="true"
                              >
                                {skill.label}
                                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#a1a1a6]">
                                  Soon
                                </span>
                              </div>
                            ),
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.article>
            ))}
          </section>
        ) : (
          <div className="flex min-h-72 items-center justify-center rounded-[24px] bg-[#f5f5f7] text-center">
            <div>
              <p className="text-[17px] font-medium text-[#1d1d1f]">
                No matching volume
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-3 text-[13px] font-medium text-[#0066CC] transition-opacity hover:opacity-75 active:opacity-60"
              >
                Clear search
              </button>
            </div>
          </div>
        )}

        <section className="mt-14 flex items-center gap-3 border-t border-[#ececec] pt-6 text-[13px] text-[#86868b]">
          <Clock3 className="h-4 w-4" />
          <span>
            Every test here is original Mori Prep material, written in the IELTS
            Academic format.
          </span>
        </section>
      </motion.div>
    </main>
  );
}
