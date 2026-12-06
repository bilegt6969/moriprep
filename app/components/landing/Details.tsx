"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import {
  CircleCheck,
  Star,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import "./landing.css";

/* Motion vocabulary for the whole section ---------------------------------
   settle: critically damped, for anything that just changes state.
   drop:   a touch of bounce, only where something arrives with momentum.   */
const settle = { type: "spring" as const, bounce: 0, duration: 0.4 };
const drop = { type: "spring" as const, bounce: 0.18, duration: 0.55 };
const easeOut = [0.23, 1, 0.32, 1] as const;

/** On screen, motion allowed. Loops only run while this is true. */
function useLive<T extends Element>(margin = "-60px") {
  const ref = useRef<T>(null);
  const inView = useInView(ref, { margin: margin as `${number}px` });
  const reduce = !!useReducedMotion();
  return { ref, inView, reduce, live: inView && !reduce };
}

/** A number that rolls to its new value instead of swapping in place. */
function Rolling({
  value,
  className,
}: {
  value: string | number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <span
      className={`relative inline-flex overflow-hidden tabular-nums ${className ?? ""}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={
            reduce
              ? { opacity: 0 }
              : { y: "55%", opacity: 0, filter: "blur(2px)" }
          }
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={
            reduce
              ? { opacity: 0 }
              : { y: "-55%", opacity: 0, filter: "blur(2px)" }
          }
          transition={{ duration: 0.32, ease: easeOut }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ========================================================================== */
/*  1. Rings: questions, accuracy, pace                                       */
/* ========================================================================== */

// A fixed answer and timing history, so every number shown is real arithmetic.
const HISTORY = [1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1];
const SECONDS = [
  82, 64, 71, 58, 66, 61, 74, 69, 55, 63, 60, 67, 58, 72, 59, 62, 57, 64, 70,
  61,
];
const BUDGET = 71; // seconds per Reading and Writing question on the DSAT

function Rings() {
  const { ref, inView, live, reduce } = useLive<HTMLDivElement>();
  const [n, setN] = useState(16);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (inView) setSeen(true);
  }, [inView]);

  useEffect(() => {
    if (!live) return;
    const t = window.setInterval(
      () => setN((v) => (v >= 20 ? 12 : v + 1)),
      1800,
    );
    return () => window.clearInterval(t);
  }, [live]);

  const correct = HISTORY.slice(0, n).reduce((a, b) => a + b, 0);
  const accuracy = Math.round((correct / n) * 100);
  const avg = Math.round(SECONDS.slice(0, n).reduce((a, b) => a + b, 0) / n);

  const rings = [
    {
      label: "Questions",
      color: "#2997ff",
      value: (n / 20) * 100,
      main: n,
      unit: "/20",
    },
    {
      label: "Accuracy",
      color: "#30d158",
      value: accuracy,
      main: accuracy,
      unit: "%",
    },
    {
      label: "Avg time",
      color: "#ff9f0a",
      value: (avg / BUDGET) * 100,
      main: avg,
      unit: `s / ${BUDGET}s`,
    },
  ];
  const show = seen || reduce;

  return (
    <div ref={ref} className="lp-rings">
      <svg viewBox="0 0 200 200" className="lp-rings__svg" aria-hidden="true">
        {rings.map((r, i) => {
          const radius = 84 - i * 22;
          return (
            <g key={r.label} transform="rotate(-90 100 100)">
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={r.color}
                strokeOpacity="0.2"
                strokeWidth="18"
              />
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={r.color}
                strokeWidth="18"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100 100"
                className="lp-rings__arc"
                style={{
                  strokeDashoffset: show ? 100 - Math.min(r.value, 99.5) : 100,
                  transitionDelay: seen && n === 16 ? `${i * 90}ms` : "0ms",
                }}
              />
            </g>
          );
        })}
      </svg>
      <dl className="lp-rings__legend">
        {rings.map((r) => (
          <div key={r.label}>
            <dt
              className="text-[0.8125rem] font-semibold tracking-[-0.005em]"
              style={{ color: r.color }}
            >
              {r.label}
            </dt>
            <dd className="mt-0.5 flex items-baseline gap-0.5 text-[1.75rem] font-semibold leading-none tracking-[-0.03em] text-[#f5f5f7]">
              <Rolling value={r.main} />
              <span className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-[#86868b]">
                {r.unit}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ========================================================================== */
/*  2. Insights: cards drop in after a session, newest on top                 */
/* ========================================================================== */

const INSIGHTS: {
  icon: LucideIcon;
  tint: string;
  title: string;
  body: string;
  when: string;
}[] = [
  {
    icon: CircleCheck,
    tint: "#30b158",
    title: "Session complete",
    body: "16 of 20 correct in Reading and Writing.",
    when: "now",
  },
  {
    icon: Target,
    tint: "#ff3b30",
    title: "Weak spot: Boundaries",
    body: "You missed 3 of the last 5. Review these next.",
    when: "now",
  },
  {
    icon: TrendingUp,
    tint: "#0a7cff",
    title: "Transitions is improving",
    body: "Up 12% compared with last week.",
    when: "now",
  },
];

function Insights() {
  const { ref, live, reduce } = useLive<HTMLDivElement>();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!live) return;
    const wait = count === 0 ? 700 : count < INSIGHTS.length ? 1900 : 4200;
    const t = window.setTimeout(
      () => setCount((c) => (c >= INSIGHTS.length ? 0 : c + 1)),
      wait,
    );
    return () => window.clearTimeout(t);
  }, [live, count]);

  const shown = (reduce ? INSIGHTS : INSIGHTS.slice(0, count))
    .slice()
    .reverse();

  return (
    <div ref={ref} className="lp-wallpaper">
      <p className="lp-wallpaper__label">After this session</p>
      <ul className="relative flex flex-col gap-2" aria-live="polite">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map(({ icon: Icon, tint, title, body, when }) => (
            <motion.li
              key={title}
              layout={!reduce}
              initial={{ opacity: 0, y: -18, scale: 0.96, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={{
                opacity: 0,
                scale: 0.97,
                filter: "blur(6px)",
                transition: { duration: 0.2, ease: easeOut },
              }}
              transition={drop}
              className="lp-glass flex items-start gap-3 px-3 py-2.5"
            >
              <span
                className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-[0.6rem] text-white"
                style={{ background: tint }}
                aria-hidden="true"
              >
                <Icon className="h-[1.125rem] w-[1.125rem]" strokeWidth={2.3} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-[0.875rem] font-semibold tracking-[-0.01em] text-[#121212]">
                    {title}
                  </p>
                  <span className="shrink-0 text-[0.75rem] text-[#3c3c43]/60">
                    {when}
                  </span>
                </div>
                <p className="text-[0.8125rem] leading-[1.35] text-[#3c3c43]/80">
                  {body}
                </p>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

/* ========================================================================== */
/*  3. Organise: a grouped list with a segmented filter and stars             */
/* ========================================================================== */

type Level = "Easy" | "Medium" | "Hard";
const LEVEL_TINT: Record<Level, string> = {
  Easy: "#30b158",
  Medium: "#ff9f0a",
  Hard: "#ff3b30",
};

const QUESTIONS: {
  id: number;
  topic: string;
  domain: string;
  math: boolean;
  level: Level;
}[] = [
  {
    id: 1,
    topic: "Linear equations",
    domain: "Algebra",
    math: true,
    level: "Medium",
  },
  {
    id: 2,
    topic: "Boundaries",
    domain: "Standard English Conventions",
    math: false,
    level: "Hard",
  },
  {
    id: 3,
    topic: "Inferences",
    domain: "Information and Ideas",
    math: false,
    level: "Hard",
  },
  {
    id: 4,
    topic: "Circles",
    domain: "Geometry and Trigonometry",
    math: true,
    level: "Easy",
  },
  {
    id: 5,
    topic: "Transitions",
    domain: "Expression of Ideas",
    math: false,
    level: "Medium",
  },
];

const FILTERS = ["All", "Starred", "Hard"] as const;
type Filter = (typeof FILTERS)[number];

function Segmented({
  value,
  onChange,
}: {
  value: Filter;
  onChange: (f: Filter) => void;
}) {
  const id = useId();
  return (
    <div
      role="radiogroup"
      aria-label="Filter questions"
      className="lp-segmented"
    >
      {FILTERS.map((f) => {
        const on = f === value;
        return (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(f)}
            className="lp-segmented__item"
            data-on={on || undefined}
          >
            {on && (
              <motion.span
                layoutId={`${id}-thumb`}
                transition={settle}
                className="lp-segmented__thumb"
                aria-hidden="true"
              />
            )}
            <span className="relative">{f}</span>
          </button>
        );
      })}
    </div>
  );
}

function Organise() {
  const reduce = !!useReducedMotion();
  const [filter, setFilter] = useState<Filter>("All");
  const [starred, setStarred] = useState<Set<number>>(() => new Set([1, 2]));

  const rows = QUESTIONS.filter((q) =>
    filter === "Starred"
      ? starred.has(q.id)
      : filter === "Hard"
        ? q.level === "Hard"
        : true,
  );
  const toggle = (id: number) =>
    setStarred((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="w-full max-w-[24rem]">
      <Segmented value={filter} onChange={setFilter} />
      <LayoutGroup>
        <motion.ul
          layout={!reduce}
          transition={settle}
          className="lp-grouped mt-3"
        >
          <AnimatePresence initial={false} mode="popLayout">
            {rows.map((q) => {
              const on = starred.has(q.id);
              return (
                <motion.li
                  key={q.id}
                  layout={!reduce}
                  initial={{ opacity: 0, filter: "blur(4px)" }}
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  exit={{
                    opacity: 0,
                    filter: "blur(4px)",
                    transition: { duration: 0.15 },
                  }}
                  transition={settle}
                  className="lp-grouped__row"
                >
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-[0.5rem] text-[0.6875rem] font-bold tracking-[-0.01em]"
                    style={
                      q.math
                        ? { background: "#e8f8ed", color: "#1f9d48" }
                        : { background: "#e6f1ff", color: "#0a6fe0" }
                    }
                    aria-hidden="true"
                  >
                    {q.math ? "M" : "RW"}
                  </span>
                  <div className="lp-grouped__body">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.9375rem] font-medium tracking-[-0.012em] text-[#121212]">
                        {q.topic}
                      </p>
                      <p className="flex items-center gap-1.5 truncate text-[0.75rem] text-[#8a8580]">
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ background: LEVEL_TINT[q.level] }}
                          aria-hidden="true"
                        />
                        {q.level}
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{q.domain}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={`${on ? "Unstar" : "Star"} ${q.topic}`}
                      onClick={() => toggle(q.id)}
                      className="lp-star"
                    >
                      <motion.span
                        animate={
                          reduce
                            ? undefined
                            : { scale: on ? [1, 1.28, 1] : [1, 0.88, 1] }
                        }
                        transition={{ duration: 0.32, ease: easeOut }}
                        className="grid"
                      >
                        <Star
                          className="h-[1.125rem] w-[1.125rem]"
                          strokeWidth={2}
                          style={{ color: on ? "#ff9f0a" : "#c7c3be" }}
                          fill={on ? "#ff9f0a" : "none"}
                        />
                      </motion.span>
                    </button>
                  </div>
                </motion.li>
              );
            })}
            {rows.length === 0 && (
              <motion.li
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="px-4 py-6 text-center text-[0.875rem] text-[#8a8580]"
              >
                No starred questions yet.
              </motion.li>
            )}
          </AnimatePresence>
        </motion.ul>
      </LayoutGroup>
    </div>
  );
}

/* ========================================================================== */
/*  4. Domains: a chart you scrub with the pointer                            */
/* ========================================================================== */

const DOMAINS: { name: string; short: string; math: boolean; pct: number }[] = [
  { name: "Information and Ideas", short: "Info", math: false, pct: 72 },
  { name: "Craft and Structure", short: "Craft", math: false, pct: 58 },
  { name: "Expression of Ideas", short: "Expr.", math: false, pct: 81 },
  {
    name: "Standard English Conventions",
    short: "Conv.",
    math: false,
    pct: 69,
  },
  { name: "Algebra", short: "Alg.", math: true, pct: 88 },
  { name: "Advanced Math", short: "Adv.", math: true, pct: 64 },
  {
    name: "Problem-Solving and Data Analysis",
    short: "Data",
    math: true,
    pct: 76,
  },
  { name: "Geometry and Trigonometry", short: "Geo.", math: true, pct: 47 },
];
const RW = "#0a7cff";
const MATH = "#30b158";

function DomainChart() {
  const { ref, inView, reduce } = useLive<HTMLDivElement>();
  const [active, setActive] = useState(4);
  const [seen, setSeen] = useState(false);
  const plot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (inView) setSeen(true);
  }, [inView]);

  // Scrub: the bar under the pointer is selected on every move, 1:1.
  const scrub = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = plot.current;
    if (!el) return;
    const { left, width } = el.getBoundingClientRect();
    const i = Math.floor(((e.clientX - left) / width) * DOMAINS.length);
    setActive(Math.max(0, Math.min(DOMAINS.length - 1, i)));
  };

  const d = DOMAINS[active];
  const grown = seen || reduce;

  return (
    <div ref={ref} className="w-full max-w-[30rem]">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className="text-[0.75rem] font-semibold uppercase tracking-[0.06em] text-[#8a8580]">
            Accuracy
          </p>
          <p className="mt-0.5 flex items-baseline text-[2.5rem] font-semibold leading-none tracking-[-0.035em] text-[#121212]">
            <Rolling value={d.pct} />
            <span className="ml-0.5 text-[1.25rem] tracking-[-0.02em] text-[#8a8580]">
              %
            </span>
          </p>
          <p
            className="mt-1.5 truncate text-[0.875rem] font-medium tracking-[-0.01em]"
            style={{ color: d.math ? MATH : RW }}
          >
            {d.name}
          </p>
        </div>
        <ul
          className="flex shrink-0 gap-3 pb-0.5 text-[0.75rem] font-medium text-[#8a8580]"
          aria-hidden="true"
        >
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: RW }} />
            R&amp;W
          </li>
          <li className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: MATH }}
            />
            Math
          </li>
        </ul>
      </div>

      <div
        ref={plot}
        onPointerMove={scrub}
        onPointerDown={scrub}
        className="lp-chart mt-5"
      >
        {[100, 50, 0].map((g) => (
          <div
            key={g}
            className="lp-chart__grid"
            style={{ bottom: `${g}%` }}
            aria-hidden="true"
          >
            <span>{g}</span>
          </div>
        ))}
        <div
          className="lp-chart__bars"
          role="group"
          aria-label="Accuracy by domain"
        >
          {DOMAINS.map((x, i) => {
            const on = i === active;
            return (
              <button
                key={x.name}
                type="button"
                aria-label={`${x.name}, ${x.pct}%`}
                aria-pressed={on}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                className="lp-chart__col"
              >
                <span
                  className="lp-chart__bar"
                  style={{
                    height: `${x.pct}%`,
                    background: x.math ? MATH : RW,
                    opacity: on ? 1 : 0.32,
                    transform: `scaleY(${grown ? 1 : 0})`,
                    transitionDelay:
                      grown && !reduce ? `0ms, ${i * 45}ms` : "0ms",
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>
      <div className="lp-chart__labels" aria-hidden="true">
        {DOMAINS.map((x, i) => (
          <span
            key={x.name}
            data-on={i === active || undefined}
            style={{ color: i === active ? "#121212" : undefined }}
          >
            {x.short}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  Tile: copy on top, a live demo below, a "+" that opens more detail        */
/* ========================================================================== */

type TileProps = {
  lead: string;
  rest: string;
  dark?: boolean;
  span: "wide" | "narrow";
  /** Anchor the demo to the top when its height changes. */
  top?: boolean;
  more: { title: string; points: string[]; href: string; link: string };
  children: ReactNode;
};

function Tile({ lead, rest, dark, span, top, more, children }: TileProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);

  return (
    <li
      className={`lp-tile lp-tile--${span} ${dark ? "lp-tile--dark" : ""}`}
      data-open={open || undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <p className="lp-tile__copy">
        <strong>{lead}</strong> {rest}
      </p>
      <div
        className={
          top ? "lp-tile__stage lp-tile__stage--top" : "lp-tile__stage"
        }
      >
        {children}
      </div>

      <button
        ref={button}
        type="button"
        className="lp-tile__more"
        aria-expanded={open}
        aria-controls={id}
        aria-label={
          open ? "Close" : `More about ${lead.replace(/\.$/, "").toLowerCase()}`
        }
        onClick={() => setOpen((o) => !o)}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path
            d="M7 1.5v11M1.5 7h11"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <div id={id} className="lp-tile__sheet" inert={!open}>
        <p className="lp-tile__sheet-title">{more.title}</p>
        <ul className="mt-5 flex flex-col gap-3.5">
          {more.points.map((p) => (
            <li key={p} className="lp-tile__point">
              {p}
            </li>
          ))}
        </ul>
        <Link href={more.href} className="lp-tile__link">
          {more.link}
          <svg width="7" height="12" viewBox="0 0 7 12" aria-hidden="true">
            <path
              d="m1 1 5 5-5 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </div>
    </li>
  );
}

/** Details that matter: four tiles, each a small working piece of the product. */
export function Details() {
  return (
    <section className="lp-container" aria-labelledby="details-heading">
      <div className="lp-section lp-hairline">
        <h2 id="details-heading" className="lp-title">
          Details that matter.
        </h2>
        <p className="lp-lede mt-5">
          We sweat the details, no matter how small.
        </p>

        <ul className="lp-bento">
          <Tile
            dark
            span="wide"
            lead="Progress, in real time."
            rest="Questions answered, accuracy and pace update the moment you submit."
            more={{
              title: "Always up to date.",
              points: [
                "Accuracy recalculated after every answer.",
                "Average time per question, so you can see your pace.",
                "Daily streaks that count every day you practice.",
              ],
              href: "/analytics",
              link: "Open Analytics",
            }}
          >
            <Rings />
          </Tile>
          <Tile
            span="narrow"
            lead="Weak spots, caught early."
            rest="When a topic starts pulling your score down, you'll know what to review next."
            more={{
              title: "Nothing slips by.",
              points: [
                "Accuracy change by domain shows what is slipping.",
                "Every answer you submit is kept in History.",
              ],
              href: "/history",
              link: "Open History",
            }}
          >
            <Insights />
          </Tile>
          <Tile
            span="narrow"
            top
            lead="Practice, organised."
            rest="Filter by difficulty and star the questions you want to come back to."
            more={{
              title: "Your list, your way.",
              points: [
                "Bookmark any question while you practice.",
                "Filter the bank by domain and difficulty.",
              ],
              href: "/question-rush",
              link: "Open the question bank",
            }}
          >
            <Organise />
          </Tile>
          <Tile
            span="wide"
            lead="Every domain, clearly."
            rest="All eight DSAT domains side by side. Drag across the chart to see where you stand."
            more={{
              title: "One view, both sections.",
              points: [
                "Four Reading and Writing domains, four Math domains.",
                "Accuracy and timing for each one.",
              ],
              href: "/analytics",
              link: "See your breakdown",
            }}
          >
            <DomainChart />
          </Tile>
        </ul>
      </div>
    </section>
  );
}
