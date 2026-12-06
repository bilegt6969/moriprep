"use client";

import { FC, ReactNode } from "react";

// --- Types ---
export interface FeatureItem {
  title: string;
  description: string;
  icon?: ReactNode; // Added support for SVG icons
}

// --- Data ---
const FEATURES: FeatureItem[] = [
  {
    title: "Official Question Bank",
    description:
      "Practice directly with integrated College Board DSAT questions covering all Reading, Writing, and Math domains. Master official test logic in a clean interface built for real exam readiness.",
  },
  {
    title: "Comprehensive Analytics",
    description:
      "Track your progress with detailed performance insights. Monitor domain accuracy rates, spot weak areas, view daily streaks, and focus your study time where it matters most.",
  },
  {
    title: "Open Lessons & Strategy",
    description:
      "Access step-by-step strategy lessons created specifically for Mongolian students. Learn test-taking logic, pacing tricks, and grammar rules without needing expensive private tutors.",
  },
  {
    title: "College Board Aligned",
    description:
      "All practice modules align directly with the official Digital SAT format, multi-stage adaptive structure, and College Board domain blueprints for complete test-day readiness.",
  },
  {
    title: "100% Free Forever",
    description:
      "A non-profit open education initiative powered by Bytecode. Zero subscriptions, zero paywalls, and zero hidden fees. Higher education prep accessible to every student.",
  },
  {
    title: "Curated Resource Library",
    description:
      "Instant access to handpicked prep books, math formula sheets, and downloadable strategy guides. Optimized for both desktop and mobile so you can practice anywhere, anytime.",
  },
];

// --- Sub-Components ---
const FeatureCard: FC<{ feature: FeatureItem }> = ({ feature }) => (
  <li className="flex flex-col gap-2 border-t border-[#e9e6e1] pt-5">
    {/* Optional Icon Slot */}
    {feature.icon && (
      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-[#0080FF]/10 text-[#0080FF]">
        {feature.icon}
      </div>
    )}
    <h3 className="lp-h3 text-[1.0625rem]">{feature.title}</h3>
    <p className="lp-body max-w-[34ch]">
      {feature.description}
    </p>
  </li>
);

// --- Main Component ---
interface FeaturesProps {
  items?: FeatureItem[];
  className?: string;
}

export const FeaturesSection: FC<FeaturesProps> = ({
  items = FEATURES,
  className = "",
}) => {
  return (
    <section
      className={`lp-section w-full bg-[#fbfaf8] ${className}`}
      aria-labelledby="features-heading"
    >
      <div className="lp-container">
        {/* Visually hidden heading for screen readers to understand the section */}
        <h2 id="features-heading" className="sr-only">
          Mori Prep Features
        </h2>

        <ul className="grid grid-cols-1 gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-16 lg:gap-y-14">
          {items.map((feature) => (
            <FeatureCard key={feature.title} feature={feature} />
          ))}
        </ul>
      </div>
    </section>
  );
};

export default FeaturesSection;
