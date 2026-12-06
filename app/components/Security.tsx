"use client";

import { FC, ReactNode } from "react";

// --- Types ---
export interface FeatureSectionProps {
  badge?: string;
  title?: ReactNode;
  description?: string;
  features?: string[];
  imageSrc?: string;
  className?: string;
}

// --- Sub-Components ---
const FeatureListItem: FC<{ text: string }> = ({ text }) => (
  <li className="flex items-start gap-3.5">
    <svg
      width="16"
      height="13"
      viewBox="0 0 18 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mt-[0.35rem] min-w-[16px] shrink-0 text-[#0a7cff]"
      aria-hidden="true"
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
      {text}
    </span>
  </li>
);

// --- Default Data ---
const DEFAULT_FEATURES = [
  "100% Free Forever",
  "No Ads or Paywalls",
  "Official Question Bank",
  "Bytecode Initiative",
  "Structured Lessons",
  "No Hidden Fees",
];

// --- Main Component ---
export const SecurityFeatureSection: FC<FeatureSectionProps> = ({
  title = (
    <>
      Zero paywalls.
      <br />
      Total focus.
    </>
  ),
  description = "Mori Prep is 100% free forever under Bytecode. No hidden subscriptions, no locked modules, and no ads—just open access to world-class DSAT preparation.",
  features = DEFAULT_FEATURES,
  className = "",
}) => {
  return (
    <section
      className={`lp-container ${className}`}
      aria-labelledby="open-education-heading"
    >
      <div className="lp-section lp-hairline grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-16">
        {/* Left Column: Image Illustration */}
        <div className="order-2 flex justify-center md:order-1">
          <img
            src="/character/yoga-horse.png"
            alt=""
            loading="lazy"
            decoding="async"
            className="h-auto w-full max-w-[18rem] sm:max-w-sm md:max-w-md"
          />
        </div>

        {/* Right Column: Content & Feature List */}
        <div className="order-1 flex flex-col items-start md:order-2">
          <h2 id="open-education-heading" className="lp-title">
            {title}
          </h2>

          <p className="lp-lede mt-5">{description}</p>

          <ul
            className="mt-8 grid w-full max-w-md grid-cols-2 gap-x-6 gap-y-3.5"
            aria-label="Open Education Features"
          >
            {features.map((feature, idx) => (
              <FeatureListItem key={idx} text={feature} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default SecurityFeatureSection;
