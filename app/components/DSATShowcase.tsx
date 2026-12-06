"use client";

import Image, { ImageProps } from "next/image";
import Link from "next/link";
import { FC, ReactNode, useState } from "react";

// --- Custom Image with Skeleton ---

interface ImageWithSkeletonProps extends ImageProps {
  wrapperClassName?: string;
  skeletonClassName?: string;
}

const ImageWithSkeleton: FC<ImageWithSkeletonProps> = ({
  wrapperClassName = "",
  skeletonClassName = "",
  ...props
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isError, setIsError] = useState(false);

  return (
    <div
      className={`relative ${props.fill ? "h-full w-full" : ""} ${wrapperClassName}`}
    >
      {!isLoaded && !isError && (
        <div
          className={`absolute inset-0 z-0 animate-pulse bg-gray-200 ${skeletonClassName}`}
          aria-hidden="true"
        />
      )}

      {isError && (
        <div
          className={`absolute inset-0 z-0 flex items-center justify-center bg-gray-100 text-gray-400 ${skeletonClassName}`}
          role="img"
          aria-label={props.alt || "Image failed to load"}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M4 5a2 2 0 012-2h12a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V5z"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M4 16l4.5-4.5a2 2 0 012.8 0L15 15l1.2-1.2a2 2 0 012.8 0L21 16"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
          </svg>
        </div>
      )}

      {!isError && (
        <Image
          {...props}
          className={`${props.className || ""} relative z-10 transition-opacity duration-500 ${
            isLoaded ? "opacity-100" : "opacity-0"
          }`}
          onLoad={(e) => {
            setIsLoaded(true);
            if (props.onLoad) props.onLoad(e);
          }}
          onError={(e) => {
            setIsError(true);
            if (props.onError) props.onError(e);
          }}
        />
      )}
    </div>
  );
};

// --- Shared Reusable Assets ---

const CheckIcon: FC<{ className?: string }> = ({
  className = "text-current",
}) => (
  <svg
    width="18"
    height="14"
    viewBox="0 0 18 14"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`mt-[0.4rem] min-w-[18px] ${className}`}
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
);

const ArrowIcon: FC = () => (
  <svg width="16" height="14" viewBox="0 0 18 15" fill="none" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M9.94417 0.373474L17.2534 7.49997L9.94417 14.6265L8.7225 13.3735L13.8492 8.37497H0L0 6.62497L13.8492 6.62497L8.7225 1.62647L9.94417 0.373474Z"
      fill="currentColor"
    />
  </svg>
);

// --- Interface Definitions ---

interface ShowcaseProps {
  badge?: string;
  badgeColorClass: string;
  title: ReactNode;
  description: string;
  bulletPoints: string[];
  /** Deprecated: the demo button had no video behind it. Kept for callers. */
  demoTitle?: string;
  demoSubtitle?: string;
  demoThumbnailSrc?: string;
  ctaLabel?: string;
  ctaHref?: string;
  videoSrc?: string;
  imageAlt?: string;
  imageSrc: string;
  reversed?: boolean;
  hideTopBorder?: boolean; // <--- ADDED PROP
}

// --- Video with loading/error state ---

const VideoWithSkeleton: FC<{ src: string; poster: string }> = ({
  src,
  poster,
}) => {
  const [isReady, setIsReady] = useState(false);
  const [isError, setIsError] = useState(false);

  if (isError) {
    return (
      <ImageWithSkeleton
        src={poster}
        alt="Video preview"
        width={1200}
        height={800}
        wrapperClassName="w-full"
        className="h-auto w-full object-cover"
        skeletonClassName="aspect-[4/3] w-full"
      />
    );
  }

  return (
    <div className="relative w-full">
      {!isReady && (
        <div
          className="absolute inset-0 z-0 animate-pulse bg-gray-200 aspect-[4/3] w-full"
          aria-hidden="true"
        />
      )}
      <video
        src={src}
        poster={poster}
        autoPlay
        loop
        muted
        playsInline
        className={`relative z-10 h-auto w-full object-cover transition-opacity duration-500 ${
          isReady ? "opacity-100" : "opacity-0"
        }`}
        onCanPlay={() => setIsReady(true)}
        onError={() => setIsError(true)}
      />
    </div>
  );
};

// --- Reusable Showcase Section Component ---

export const FeatureShowcase: FC<ShowcaseProps> = ({
  badgeColorClass,
  title,
  description,
  bulletPoints,
  ctaLabel,
  ctaHref,
  videoSrc = "",
  imageSrc,
  imageAlt = "App interface preview",
  reversed = false,
  hideTopBorder = false,
}) => {
  return (
    <section className="w-full bg-white">
      <div className="lp-container">
        <div
          className={`lp-section grid grid-cols-1 items-center gap-y-12 md:grid-cols-2 md:gap-x-16 lg:gap-x-24 ${
            hideTopBorder ? "" : "lp-hairline"
          }`}
        >
          {/* Copy */}
          <div
            className={`flex flex-col ${reversed ? "md:order-2" : "md:order-1"}`}
          >
            <h2 className="lp-title">{title}</h2>
            <p className="lp-lede mt-5">{description}</p>

            <ul className={`mt-7 flex flex-col gap-3.5 ${badgeColorClass}`}>
              {bulletPoints.map((point) => (
                <li key={point} className="flex items-start gap-3.5">
                  <CheckIcon />
                  <span className="text-[1.0625rem] font-medium leading-[1.5] tracking-[-0.01em] text-[#121212]">
                    {point}
                  </span>
                </li>
              ))}
            </ul>

            {ctaHref && ctaLabel && (
              <Link href={ctaHref} className={`lp-link mt-6 ${badgeColorClass}`}>
                {ctaLabel}
                <ArrowIcon />
              </Link>
            )}
          </div>

          {/* Media */}
          <div className={reversed ? "md:order-1" : "md:order-2"}>
            <div className="relative mx-auto w-full max-w-[40rem] rounded-[1.5rem] bg-[#f6f5f3] p-2 sm:p-3">
              <div className="relative w-full overflow-hidden rounded-[1rem] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-12px_rgba(0,0,0,0.12)]">
                <div
                  aria-hidden="true"
                  className="flex h-7 items-center gap-1.5 border-b border-[#f1efec] px-3"
                >
                  <span className="h-2 w-2 rounded-full bg-[#ff5f57]" />
                  <span className="h-2 w-2 rounded-full bg-[#febc2e]" />
                  <span className="h-2 w-2 rounded-full bg-[#28c840]" />
                  <span className="mx-auto h-3.5 w-36 max-w-[40%] rounded-full bg-[#f6f5f3]" />
                </div>
                {videoSrc ? (
                  <VideoWithSkeleton src={videoSrc} poster={imageSrc} />
                ) : (
                  <ImageWithSkeleton
                    src={imageSrc}
                    alt={imageAlt}
                    width={1200}
                    height={800}
                    sizes="(min-width: 768px) 50vw, 100vw"
                    wrapperClassName="w-full"
                    className="h-auto w-full object-cover"
                    skeletonClassName="aspect-[4/3] w-full"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// --- Main Showcase Section Component ---

export function DSATShowcase() {
  return (
    <div className="flex flex-col bg-white">
      {/* Question Bank Practice Section */}
      <FeatureShowcase
        hideTopBorder={true} // <--- REMOVES BORDER FOR THIS SECTION ONLY
        badge="Practice"
        badgeColorClass="text-[#10B981]" // Tailwind Emerald-500
        title={
          <>
            Practice the domains{" "}
            <span className="text-[#10B981]">you care about.</span>
          </>
        }
        description="Filter thousands of official College Board DSAT practice questions by domain, topic, and difficulty to target your exact study needs."
        bulletPoints={[
          "All DSAT Domains",
          "Instant Explanations",
          "Bluebook-Style UI",
        ]}
        ctaLabel="Open the question bank"
        ctaHref="/question-rush"
        imageSrc="/assets/image.png"
        imageAlt="Math question bank filtered by Algebra topics"
        reversed={false}
      />

      {/* Performance Analytics Section */}
      <FeatureShowcase
        badge="Analytics"
        badgeColorClass="text-[#F97316]" // Tailwind Orange-500
        title={
          <>
            Test performance you{" "}
            <span className="text-[#F97316]">can understand.</span>
          </>
        }
        description="Clear domain accuracy breakdowns and real-time pacing metrics. No confusing test jargon—just instant clarity on what to review next."
        bulletPoints={[
          "Domain Accuracy Tracking",
          "Weak Spot Identification",
          "Real-Time Pacing Metrics",
        ]}
        ctaLabel="See your analytics"
        ctaHref="/analytics"
        imageSrc="/assets/image copy.png"
        imageAlt="Analytics dashboard with daily accuracy and pacing"
        reversed={true}
      />
    </div>
  );
}

export default function FeaturesPage() {
  return (
    <main className="flex min-h-screen flex-col bg-white">
      {/* Question Bank Practice Section */}
      <FeatureShowcase
        hideTopBorder={true} // <--- REMOVES BORDER FOR THIS SECTION ONLY
        badge="Practice"
        badgeColorClass="text-[#10B981]" // Tailwind Emerald-500
        title={
          <>
            Practice the domains{" "}
            <span className="text-[#10B981]">you care about.</span>
          </>
        }
        description="Filter thousands of official College Board DSAT practice questions by domain, topic, and difficulty to target your exact study needs."
        bulletPoints={[
          "All DSAT Domains",
          "Instant Explanations",
          "Bluebook-Style UI",
        ]}
        demoTitle="Question Bank Demo"
        demoThumbnailSrc="/videos/promo-watch.png"
        imageSrc="/videos/promo-watch.png"
        reversed={false}
      />

      {/* Performance Analytics Section */}
      <FeatureShowcase
        badge="Analytics"
        badgeColorClass="text-[#F97316]" // Tailwind Orange-500
        title={
          <>
            Test performance you{" "}
            <span className="text-[#F97316]">can understand.</span>
          </>
        }
        description="Clear domain accuracy breakdowns and real-time pacing metrics. No confusing test jargon—just instant clarity on what to review next."
        bulletPoints={[
          "Domain Accuracy Tracking",
          "Weak Spot Identification",
          "Real-Time Pacing Metrics",
        ]}
        demoTitle="Analytics Overview"
        demoThumbnailSrc="/videos/promo-activity.png"
        imageSrc="/videos/promo-activity.png"
        reversed={true}
      />
    </main>
  );
}
