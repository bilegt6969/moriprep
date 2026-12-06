import { cn } from "lib/cn";
import Link from "next/link";
import type { ReactNode } from "react";
import "./landing.css";

/**
 * Warm tile that crops a phone at the bottom with a soft fade. `size` picks
 * the crop: the trio rows use "short" and "tall"; showcases use "feature",
 * which also scales the device up.
 */
export function PhoneCrop({
  children,
  size = "short",
  className,
}: {
  children: ReactNode;
  size?: "short" | "tall" | "feature";
  className?: string;
}) {
  return (
    <div className={cn("lp-crop", `lp-crop--${size}`, className)}>
      <div className="lp-crop__device">{children}</div>
    </div>
  );
}

/** Centered, colored caption under a phone. Becomes a link when given href. */
export function SectionLabel({
  color,
  icon,
  href,
  children,
}: {
  color: string;
  icon: ReactNode;
  href?: string;
  children: ReactNode;
}) {
  const body = (
    <>
      {icon}
      {children}
    </>
  );
  return href ? (
    <Link href={href} className="lp-caption lp-caption--link" style={{ color }}>
      {body}
    </Link>
  ) : (
    <p className="lp-caption" style={{ color }}>
      {body}
    </p>
  );
}

/** Small colored kicker above a section title. */
export function Eyebrow({
  color,
  children,
}: {
  color: string;
  children: ReactNode;
}) {
  return (
    <p className="lp-eyebrow" style={{ color }}>
      {children}
    </p>
  );
}

export function ArrowUpRight() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 11 11 3M5 3h6v6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
