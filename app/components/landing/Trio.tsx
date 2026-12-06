"use client";

import type { ReactNode } from "react";
import { ReadAlongHeading } from "../SendReceiveSwap";
import { PhoneFrame } from "./PhoneFrame";
import { LearnDemo, PracticeDemo, ReviewDemo } from "./PhoneDemos";
import { PhoneCrop, SectionLabel } from "./ui";

function PracticeIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <rect width="14" height="14" rx="7" fill="currentColor" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10.0744 4.54235C10.2506 4.03884 9.76658 3.55484 9.26307 3.73107L3.53771 5.73494C2.99344 5.92544 2.96251 6.68351 3.48946 6.91771L5.16162 7.6609C5.23783 7.69476 5.32794 7.64563 5.39673 7.59849L7.34209 6.26566C7.55084 6.12263 7.79972 6.38084 7.64911 6.58419L6.27378 8.44112C6.21535 8.52002 6.13945 8.63238 6.17932 8.7221L6.88771 10.316C7.12191 10.8429 7.87998 10.812 8.07048 10.2677L10.0744 4.54235Z"
        fill="white"
      />
    </svg>
  );
}

function LearnIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <rect width="14" height="14" rx="7" fill="currentColor" />
      <path
        d="M7 3.9v5.7m0 0 2.15-2.15M7 9.6 4.86 7.47"
        stroke="white"
        strokeWidth="1.43"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ReviewIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <rect width="14" height="14" rx="7" fill="currentColor" />
      <path
        d="M4.3 5.3A3 3 0 0 1 9.6 5.6M9.7 8.7A3 3 0 0 1 4.4 8.4"
        stroke="white"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M9.9 3.9v1.9H8M4.1 10.1V8.2H6"
        stroke="white"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const TRIO: {
  label: string;
  color: string;
  icon: ReactNode;
  demo: ReactNode;
}[] = [
  {
    label: "Practice",
    color: "#018dff",
    icon: <PracticeIcon />,
    demo: <PracticeDemo />,
  },
  {
    label: "Learn",
    color: "#34c759",
    icon: <LearnIcon />,
    demo: <LearnDemo />,
  },
  {
    label: "Review",
    color: "#747484",
    icon: <ReviewIcon />,
    demo: <ReviewDemo />,
  },
];

/** Practice, learn, review: three live phones under the read-along title. */
export function Trio() {
  return (
    <section className="lp-container" aria-labelledby="trio-heading">
      <div className="lp-section lp-hairline">
        <h2
          id="trio-heading"
          className="lp-title"
          aria-label="Practice, learn, review. All in one place."
        >
          <ReadAlongHeading />
        </h2>

        <div className="lp-swipe mt-10 md:mt-12 md:grid-cols-3">
          {TRIO.map((t) => (
            <div key={t.label} className="lp-swipe__item">
              <PhoneCrop>
                <PhoneFrame label={`${t.label} demo`}>{t.demo}</PhoneFrame>
              </PhoneCrop>
              <SectionLabel color={t.color} icon={t.icon}>
                {t.label}
              </SectionLabel>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
