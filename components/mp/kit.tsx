"use client";

/**
 * Mori Prep app kit: the shared building blocks for the signed-in pages
 * (Overview, Question Rush, Practice Test, Vocabulary, History, ...).
 *
 * Look: family.co's bright palette, big tight headlines and soft panels.
 * Feel: Apple-style restraint. bounce:0 springs, scale(0.97) on press,
 * hover only on real pointers, nothing moves when reduced motion is on.
 */

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type Variants,
} from "framer-motion";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, type CSSProperties, type ReactNode } from "react";
import "./mp.css";

/* -------------------------------------------------------------------------- */
/*  Tokens                                                                    */
/* -------------------------------------------------------------------------- */

export const HUES = {
  blue: { c: "#3784f4", t: "#eaf2ff", d: "#1d5fc7" },
  green: { c: "#2fbf71", t: "#e6f8ee", d: "#17864b" },
  orange: { c: "#ff6a1f", t: "#fff0e6", d: "#c2410c" },
  yellow: { c: "#ffb21e", t: "#fff5dc", d: "#a16207" },
  pink: { c: "#f45ca2", t: "#fdebf4", d: "#be185d" },
  purple: { c: "#8b5cf6", t: "#f1ebff", d: "#6d28d9" },
  teal: { c: "#14b8c4", t: "#e2f7f8", d: "#0e7490" },
  ink: { c: "#121212", t: "#f6f5f3", d: "#121212" },
} as const;

export type Hue = keyof typeof HUES;

export const EASE = [0.23, 1, 0.32, 1] as const;
export const SPRING = { type: "spring", bounce: 0, duration: 0.45 } as const;

/** Section colors used everywhere so Reading & Writing / Math read the same on every page. */
export const SECTION_HUE = { rw: "green", math: "blue" } as const satisfies Record<string, Hue>;

const MATH_DOMAINS = new Set([
  "Algebra",
  "Advanced Math",
  "Problem-Solving and Data Analysis",
  "Geometry and Trigonometry",
]);

/** Whether a DSAT domain belongs to the Math section. */
export const isMathDomain = (domain?: string | null) =>
  !!domain && (MATH_DOMAINS.has(domain) || /math|algebra|geometry|data analysis/i.test(domain));

/* -------------------------------------------------------------------------- */
/*  Motion                                                                    */
/* -------------------------------------------------------------------------- */

export const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.02 } },
};

export const rise: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
};

/** Page wrapper: width, rhythm and a single staggered entrance. */
export function MpPage({
  children,
  className = "",
  wide = false,
}: {
  children: ReactNode;
  className?: string;
  wide?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.main
      variants={stagger}
      initial={reduce ? false : "hidden"}
      animate="show"
      className={`mp mx-auto w-full ${wide ? "max-w-[1240px]" : "max-w-[1120px]"} pb-20 pt-2 font-sans antialiased md:pt-6 ${className}`}
    >
      {children}
    </motion.main>
  );
}

/** Any block that should take part in the page's entrance stagger. */
export function Rise({
  children,
  className,
  as = "div",
  style,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "header" | "li" | "article";
  style?: CSSProperties;
}) {
  const M = motion[as];
  return (
    <M variants={rise} className={className} style={style}>
      {children}
    </M>
  );
}

/* -------------------------------------------------------------------------- */
/*  Hero                                                                      */
/* -------------------------------------------------------------------------- */

export function MpHero({
  eyebrow,
  hue = "blue",
  title,
  lede,
  actions,
  art,
  artAlt = "",
  aside,
}: {
  eyebrow?: ReactNode;
  hue?: Hue;
  title: ReactNode;
  lede?: ReactNode;
  actions?: ReactNode;
  /** Path to a mascot image in /public. */
  art?: string;
  artAlt?: string;
  /** Anything to show on the right instead of art (e.g. a stat). */
  aside?: ReactNode;
}) {
  return (
    <Rise as="header" className="mb-8 flex items-end justify-between gap-6 md:mb-12">
      <div className="min-w-0 max-w-[44rem]">
        {eyebrow && (
          <p className="mp-eyebrow mb-3" style={{ color: HUES[hue].c }}>
            {eyebrow}
          </p>
        )}
        <h1 className="mp-display">{title}</h1>
        {lede && <p className="mp-lede mt-4 max-w-[36rem]">{lede}</p>}
        {actions && <div className="mt-6 flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {aside}
      {art && !aside && (
        <Image
          src={art}
          alt={artAlt}
          width={220}
          height={220}
          priority
          className="pointer-events-none hidden h-[150px] w-auto shrink-0 select-none object-contain md:block lg:h-[190px]"
        />
      )}
    </Rise>
  );
}

/* -------------------------------------------------------------------------- */
/*  Building blocks                                                           */
/* -------------------------------------------------------------------------- */

/** Rounded colored square with a white glyph, like an iOS settings icon. */
export function MpIcon({
  icon: Icon,
  hue = "blue",
  size = 36,
  soft = false,
  className = "",
}: {
  icon: LucideIcon;
  hue?: Hue;
  size?: number;
  soft?: boolean;
  className?: string;
}) {
  const h = HUES[hue];
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        background: soft ? h.t : h.c,
        color: soft ? h.c : "#fff",
      }}
    >
      <Icon style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={2.2} />
    </span>
  );
}

export function MpSection({
  title,
  sub,
  action,
  children,
  className = "",
  id,
}: {
  title: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <Rise as="section" className={`mt-12 md:mt-16 ${className}`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <h2 id={id} className="mp-h2">
            {title}
          </h2>
          {sub && <p className="mp-lede mt-1.5 !text-[15px]">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </Rise>
  );
}

/** Small colored stat: label, big number, optional footnote. */
export function MpStat({
  label,
  value,
  unit,
  foot,
  hue = "blue",
  icon,
  className = "",
  children,
}: {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  foot?: ReactNode;
  hue?: Hue;
  icon?: LucideIcon;
  className?: string;
  children?: ReactNode;
}) {
  const h = HUES[hue];
  return (
    <div className={`mp-card flex flex-col ${className}`}>
      <div className="flex items-center gap-2.5">
        {icon && <MpIcon icon={icon} hue={hue} size={28} />}
        <p className="text-[14px] font-semibold tracking-[-0.01em]" style={{ color: hue === "yellow" ? h.d : h.c }}>
          {label}
        </p>
      </div>
      <div className="mt-6 flex items-baseline gap-1.5">
        <span className="mp-num text-[44px] md:text-[52px]">{value}</span>
        {unit && <span className="text-[15px] font-medium text-[var(--mp-muted)]">{unit}</span>}
      </div>
      {foot && <p className="mt-2 text-[13.5px] leading-snug text-[var(--mp-muted)]">{foot}</p>}
      {children}
    </div>
  );
}

/** Colored launch tile used for quick actions (OnePrep-style "jump in" grid). */
export function MpLaunch({
  href,
  hue,
  icon,
  title,
  desc,
  meta,
  external,
}: {
  href: string;
  hue: Hue;
  icon: LucideIcon;
  title: string;
  desc: string;
  meta?: ReactNode;
  external?: boolean;
}) {
  const h = HUES[hue];
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <MpIcon icon={icon} hue={hue} size={40} />
        {meta && (
          <span className="mp-chip !h-[26px] bg-white !text-[12px] text-[var(--mp-muted)]">
            {meta}
          </span>
        )}
      </div>
      <p className="mp-h3 mt-6">{title}</p>
      <p className="mt-1 text-[14px] leading-snug text-[var(--mp-muted)]">{desc}</p>
      <span
        aria-hidden="true"
        className="absolute bottom-5 right-5 grid h-8 w-8 place-items-center rounded-full bg-white transition-transform duration-300 group-hover:translate-x-0.5"
        style={{ color: h.c }}
      >
        <ArrowGlyph />
      </span>
    </>
  );
  const cls =
    "mp-card mp-press group relative block min-h-[184px] pb-14 outline-none focus-visible:ring-2 focus-visible:ring-offset-2";
  const style = { ["--tw-ring-color" as string]: h.c } as CSSProperties;
  return external ? (
    <a href={href} className={cls} style={style} target="_blank" rel="noreferrer">
      {inner}
    </a>
  ) : (
    <Link href={href} className={cls} style={style}>
      {inner}
    </Link>
  );
}

export function ArrowGlyph({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={(size * 12) / 14} viewBox="0 0 18 15" fill="none" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.94417 0.373474L17.2534 7.49997L9.94417 14.6265L8.7225 13.3735L13.8492 8.37497H0L0 6.62497L13.8492 6.62497L8.7225 1.62647L9.94417 0.373474Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Progress bar that grows in once. */
export function MpBar({
  value,
  hue = "blue",
  color,
  delay = 0,
  className = "",
  label,
}: {
  /** 0..1 */
  value: number;
  hue?: Hue;
  color?: string;
  delay?: number;
  className?: string;
  label?: string;
}) {
  const reduce = useReducedMotion();
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <div
      className={`mp-track ${className}`}
      role={label ? "progressbar" : undefined}
      aria-label={label}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-valuenow={label ? Math.round(v * 100) : undefined}
    >
      <motion.span
        style={{ background: color ?? HUES[hue].c }}
        initial={reduce ? false : { scaleX: 0 }}
        animate={{ scaleX: v }}
        transition={{ duration: 0.9, ease: EASE, delay }}
      />
    </div>
  );
}

/** Ring progress with content in the middle. */
export function MpRing({
  value,
  hue = "green",
  color,
  size = 132,
  stroke = 12,
  track = "rgba(18,18,18,0.08)",
  children,
}: {
  value: number;
  hue?: Hue;
  color?: string;
  size?: number;
  stroke?: number;
  track?: string;
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color ?? HUES[hue].c}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: v, opacity: v === 0 ? 0 : 1 }}
          transition={{ duration: 1, ease: EASE, delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** Number that counts up once when its value arrives. */
export function CountUp({
  value,
  className,
  suffix = "",
  grouping = true,
}: {
  value: number;
  className?: string;
  suffix?: string;
  grouping?: boolean;
}) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? value : 0);
  const text = useTransform(mv, (v) => {
    const n = Math.round(v);
    return (grouping ? n.toLocaleString("en-US") : String(n)) + suffix;
  });
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { duration: 0.9, ease: EASE });
    return () => c.stop();
  }, [value, reduce, mv]);
  return <motion.span className={className}>{text}</motion.span>;
}

/** Pill segmented control with a sliding thumb. */
export function MpSegmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  const id = useId();
  const reduce = useReducedMotion();
  return (
    <div className="mp-seg" role="group" aria-label={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(o.value)}>
            {on && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={reduce ? { duration: 0 } : SPRING}
                className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06),0_2px_8px_-2px_rgba(0,0,0,0.1)]"
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Friendly empty state with a mascot. */
export function MpEmpty({
  art = "/character/student.png",
  title,
  body,
  action,
  className = "",
}: {
  art?: string;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center px-6 py-10 text-center ${className}`}>
      <Image src={art} alt="" width={120} height={120} className="h-[96px] w-auto object-contain" />
      <p className="mp-h3 mt-4">{title}</p>
      {body && <p className="mt-1.5 max-w-[30ch] text-[14px] leading-snug text-[var(--mp-muted)]">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Banner nudging guests to sign in so progress is saved. */
export function MpSignInBanner({ what = "your progress" }: { what?: string }) {
  const pathname = usePathname();
  return (
    <Rise className="mb-8">
      <div className="mp-card flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <Image src="/character/yoga-horse.png" alt="" width={72} height={72} className="h-14 w-14 shrink-0 object-contain" />
        <div className="min-w-0 flex-1">
          <p className="mp-h3">You&apos;re browsing as a guest.</p>
          <p className="mt-0.5 text-[14px] text-[var(--mp-muted)]">Sign in to save {what}. It&apos;s free, forever.</p>
        </div>
        <Link href={`/sign-in?next=${encodeURIComponent(pathname ?? "/overview")}`} className="mp-btn mp-btn--ink mp-btn--sm mp-press">
          Sign in
        </Link>
      </div>
    </Rise>
  );
}
