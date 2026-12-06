"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export default function CallToAction() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isError, setIsError] = useState(false);

  return (
    <section className="relative w-full overflow-hidden bg-[#fbfaf8] pb-[clamp(3.5rem,8vw,5.75rem)] pt-[clamp(2rem,6vw,4.875rem)]">
      <div className="lp-container relative">
        {/* Wrapper: stacked column on mobile, normal flow (with absolute image) on desktop */}
        <div className="flex flex-col md:block">
          {/* Character image */}
          <div
            className="
              relative mb-2 flex h-[15rem] items-center justify-center overflow-hidden sm:h-[19rem]
              md:mb-0 md:h-auto md:overflow-visible md:absolute md:inset-y-0 md:left-1/2 md:right-0
              md:flex md:items-center md:justify-start md:-translate-y-1 md:mb-0
              pointer-events-none
            "
          >
            {/* Intentionally large arbitrary values - exceeds standard Tailwind spacing for prominent CTA image */}
            {/* Using actual image aspect ratio (1080x1920 = 9/16) */}
            <div className="relative w-300 sm:w-350 md:w-400 lg:w-450 xl:w-500 aspect-9/16">
              {!isLoaded && !isError && (
                <div
                  className="absolute inset-0 z-0 animate-pulse rounded-xl bg-gray-200"
                  aria-hidden="true"
                />
              )}

              {/* Illustration is decorative, so a failed load just quietly
                  leaves empty space rather than showing an error glyph —
                  but we still stop the skeleton from pulsing forever. */}
              {!isError && (
                <Image
                  src="/character/moriprep.png"
                  alt=""
                  fill
                  sizes="(min-width: 768px) 60vw, 100vw"
                  className={`object-contain transition-opacity duration-500 ${
                    isLoaded ? "opacity-100" : "opacity-0"
                  }`}
                  style={{ objectPosition: "center" }}
                  onLoad={() => setIsLoaded(true)}
                  onError={() => setIsError(true)}
                />
              )}
            </div>
          </div>

          {/* Content */}
          <div
            className="
              flex flex-col items-center gap-4 text-center
              md:items-start md:text-left md:pr-[60%]
              text-[#474645] relative z-10
            "
          >
            <div className="flex flex-col gap-4 md:gap-5">
              <h2 className="lp-title m-0">Explore Mori Prep</h2>
              <p className="lp-lede m-0">
                Mori Prep is Mongolia’s first open Digital SAT platform built by
                Bytecode to make top-tier university preparation free and
                accessible to everyone.
              </p>
            </div>

            <Link href="/question-rush" className="lp-button mt-3">
              <span className="inline-flex items-center gap-2">
                Start practicing free
                <svg
                  width="18"
                  height="15"
                  viewBox="0 0 18 15"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M9.94417 0.373474L17.2534 7.49997L9.94417 14.6265L8.7225 13.3735L13.8492 8.37497H0L0 6.62497L13.8492 6.62497L8.7225 1.62647L9.94417 0.373474Z"
                    fill="currentColor"
                  />
                </svg>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
