"use client";

import { motion, useReducedMotion } from "framer-motion";
import { memo, useEffect, useRef, useState } from "react";
import { SlotText } from "slot-text/react";
import "slot-text/style.css";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

// Critically damped spring: settles without overshoot (Apple default).
const itemVariants = {
  hidden: { opacity: 0, y: 16, filter: "blur(6px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { type: "spring" as const, bounce: 0, duration: 0.7 },
  },
};

const textVariants = {
  hidden: { opacity: 0, y: 15, filter: "blur(12px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { type: "spring" as const, stiffness: 80, damping: 20 },
  },
};

const schools = [
  { logo: "harvard.png", url: "https://www.harvard.edu" },
  { logo: "mit.avif", url: "https://www.mit.edu" },
  { logo: "stanford.png", url: "https://www.stanford.edu" },
  { logo: "yale.avif", url: "https://www.yale.edu" },
  { logo: "princeton.png", url: "https://www.princeton.edu" },
  { logo: "1.png", url: "https://www.yonsei.ac.kr" },
  { logo: "2.png", url: "https://www.kaist.ac.kr" },
  { logo: "3.png", url: "https://www.reed.edu" },
  { logo: "4.png", url: "https://www.sewanee.edu" },
  { logo: "5.png", url: "https://www.case.edu" },
  { logo: "6.png", url: "https://www.wfu.edu" },
  { logo: "7.png", url: "https://shanghai.nyu.edu" },
  { logo: "8.png", url: "https://www.utoronto.ca" },
  { logo: "9.png", url: "https://dukekunshan.edu.cn" },
];

const moriMorphDuration = 1400;
const moriMorphHold = 2200;

function GooMorphMori() {
  const reduceMotion = useReducedMotion();
  const [currentWord, setCurrentWord] = useState("mori");
  const [nextWord, setNextWord] = useState("морь");
  const [isMorphing, setIsMorphing] = useState(false);
  const wordMeasureRef = useRef<HTMLSpanElement>(null);
  const [wordWidths, setWordWidths] = useState<{
    mori: number;
    cyrillic: number;
  }>();

  useEffect(() => {
    if (reduceMotion) return;

    let morphTimeout: number | undefined;
    const holdTimeout = window.setTimeout(() => {
      setIsMorphing(true);
      morphTimeout = window.setTimeout(() => {
        setCurrentWord(nextWord);
        setNextWord(currentWord);
        setIsMorphing(false);
      }, moriMorphDuration);
    }, moriMorphHold);

    return () => {
      if (morphTimeout) window.clearTimeout(morphTimeout);
      window.clearTimeout(holdTimeout);
    };
  }, [currentWord, nextWord, reduceMotion]);

  useEffect(() => {
    const measureElement = wordMeasureRef.current;
    if (!measureElement) return;

    const mori = measureElement.children[0];
    const cyrillic = measureElement.children[1];
    const measureWords = () => {
      setWordWidths({
        mori: mori.getBoundingClientRect().width,
        cyrillic: cyrillic.getBoundingClientRect().width,
      });
    };

    measureWords();
    const resizeObserver = new ResizeObserver(measureWords);
    resizeObserver.observe(mori);
    resizeObserver.observe(cyrillic);

    return () => resizeObserver.disconnect();
  }, []);

  const cyrillicScale =
    wordWidths && wordWidths.cyrillic > 0
      ? wordWidths.mori / wordWidths.cyrillic
      : undefined;
  const cyrillicFontSize =
    cyrillicScale === undefined
      ? undefined
      : { fontSize: `${cyrillicScale * 100}%` };
  const horizontalPadding =
    wordWidths === undefined ? undefined : Math.max(2, wordWidths.mori * 0.025);

  return (
    <>
      <svg className="hero-goo-filter" aria-hidden="true">
        <filter id="mori-goo-morph">
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140"
          />
        </filter>
      </svg>
      <span
        className={`hero-goo-morph text-[1.35em] font-eb-garamond font-light${isMorphing ? " is-melting" : ""}`}
        role="status"
        aria-live="polite"
        aria-label={isMorphing ? nextWord : currentWord}
        style={
          wordWidths === undefined || horizontalPadding === undefined
            ? undefined
            : {
                width: `${wordWidths.mori + horizontalPadding * 2}px`,
                paddingLeft: `${horizontalPadding}px`,
                paddingRight: `${horizontalPadding}px`,
              }
        }
      >
        <span
          className={`hero-goo-word hero-goo-word-current${currentWord === "морь" ? " hero-goo-word-cyrillic" : ""}`}
          aria-hidden="true"
          style={currentWord === "морь" ? cyrillicFontSize : undefined}
        >
          <span
            className={`hero-goo-word-text${currentWord === "морь" ? " hero-goo-word-text-cyrillic" : ""}`}
          >
            {currentWord}
          </span>
        </span>
        <span
          className={`hero-goo-word hero-goo-word-next${nextWord === "морь" ? " hero-goo-word-cyrillic" : ""}`}
          aria-hidden="true"
          style={nextWord === "морь" ? cyrillicFontSize : undefined}
        >
          <span
            className={`hero-goo-word-text${nextWord === "морь" ? " hero-goo-word-text-cyrillic" : ""}`}
          >
            {nextWord}
          </span>
        </span>
        <span
          ref={wordMeasureRef}
          className="hero-goo-measure"
          aria-hidden="true"
        >
          <span className="hero-goo-word-text">mori</span>
          <span className="hero-goo-word-text hero-goo-word-text-cyrillic">
            морь
          </span>
        </span>
      </span>
    </>
  );
}

function MagneticStartButton() {
  const reduceMotion = useReducedMotion();
  const [offset, setOffset] = useState({
    buttonX: 0,
    buttonY: 0,
    labelX: 0,
    labelY: 0,
  });

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (reduceMotion) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - bounds.left - bounds.width / 2;
    const dy = event.clientY - bounds.top - bounds.height / 2;
    const distance = Math.hypot(dx, dy);
    const pull = distance < 130 ? 1 - (distance / 130) * 0.35 : 0;

    setOffset({
      buttonX: dx * 0.32 * pull,
      buttonY: dy * 0.38 * pull,
      labelX: dx * 0.14 * pull,
      labelY: dy * 0.18 * pull,
    });
  };

  return (
    <div
      className="relative inline-block p-1.5"
      onMouseMove={handleMouseMove}
      onMouseLeave={() =>
        setOffset({ buttonX: 0, buttonY: 0, labelX: 0, labelY: 0 })
      }
    >
      <div
        className="relative will-change-transform"
        style={{
          transform: `translate3d(${offset.buttonX}px, ${offset.buttonY}px, 0)`,
          transition: reduceMotion
            ? undefined
            : "transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
      >
        <a href="/question-rush" className="lp-button relative z-10">
          <span
            className="inline-flex items-center gap-3"
            style={{
              transform: `translate3d(${offset.labelX}px, ${offset.labelY}px, 0)`,
              transition: reduceMotion
                ? undefined
                : "transform 150ms cubic-bezier(0.2, 0.8, 0.2, 1)",
            }}
          >
            Start Practicing
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 12h13M13 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </a>
      </div>
    </div>
  );
}

// ==========================================
// ISOLATED TICKER COMPONENT
// Memoized so it NEVER re-renders when the text changes.
//
// NOTE: previously this tracked per-image "loaded" state via a Set that was
// never read anywhere (dead code), and was additionally broken because both
// duplicated ticker tracks reused the same 0..N index, so load events from
// group 2 collided with group 1 in the Set. Removed entirely — the ticker
// doesn't need to react to individual image load state, and if we ever do
// want per-logo load state again, group1/group2 need distinct key namespaces
// (e.g. `g1-${index}` / `g2-${index}`) rather than colliding on `index`.
// ==========================================
const schoolName = (url: string) =>
  url.replace(/^https?:\/\/(www\.)?/, "").replace(/\.(edu|ac\.kr|edu\.cn|ca)$/, "");

const LogoGroup = ({ hidden = false }: { hidden?: boolean }) => (
  <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
    {schools.map((school) => (
      <li key={school.logo} className="shrink-0">
        <a
          href={school.url}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={hidden ? -1 : undefined}
          className="lp-press flex h-14 w-32 items-center justify-center px-5 sm:w-44 sm:px-8 md:w-52 md:px-10"
        >
          <img
            src={`/schools/${school.logo}`}
            alt={hidden ? "" : schoolName(school.url)}
            width="150"
            height="60"
            loading="lazy"
            decoding="async"
            className="h-8 w-auto object-contain opacity-45 grayscale transition-[opacity,filter] duration-300 hover:opacity-100 hover:grayscale-0 sm:h-10 md:h-11"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
        </a>
      </li>
    ))}
  </ul>
);

const LogoTicker = memo(() => {
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-5">
      <p className="mb-1.5 text-center text-[0.75rem] font-medium tracking-[-0.005em] text-neutral-500">
        Trusted by students admitted to
      </p>
      <div
        className="relative overflow-hidden"
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, transparent, black 12%, black 88%, transparent)",
          maskImage:
            "linear-gradient(to right, transparent, black 12%, black 88%, transparent)",
        }}
      >
        <div className="lp-marquee">
          <LogoGroup />
          <LogoGroup hidden />
        </div>
      </div>
    </div>
  );
});

LogoTicker.displayName = "LogoTicker";

export function Hero() {
  const [rotatingWord, setRotatingWord] = useState("Free");
  const words = ["Free", "Super", "Open"];
  const [wordIndex, setWordIndex] = useState(0);

  // Track image load state.
  // imgLoaded === true  -> render the real <img>, hide skeleton
  // imgError  === true  -> render a graceful fallback, hide skeleton
  // both false           -> still loading, show skeleton
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setWordIndex((previous) => (previous + 1) % words.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setRotatingWord(words[wordIndex] || "Free");
  }, [wordIndex]);

  useEffect(() => {
    const el = imgRef.current;
    if (!el) return;

    // Handles the case where the browser already resolved the image
    // (cached, or resolved before React attached the onLoad listener).
    if (el.complete) {
      if (el.naturalWidth > 0) {
        setImgLoaded(true);
      } else {
        // complete but naturalWidth 0 means it errored
        setImgError(true);
      }
      return;
    }

    // Safety net: if neither load nor error fires within a few seconds
    // (flaky network, dropped event, etc.), fall back to the error state
    // rather than forcing opacity-100 on an <img> that never actually
    // resolved (which previously showed a broken-image icon).
    const timeout = setTimeout(() => {
      if (el.complete && el.naturalWidth > 0) {
        setImgLoaded(true);
      } else {
        setImgError(true);
      }
    }, 6000);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <section
      id="join"
      className="relative flex min-h-[100svh] items-start justify-center overflow-hidden bg-white pt-[clamp(7.5rem,17svh,9.5rem)] md:h-screen md:min-h-[44rem] md:items-center md:pt-0"
    >
      {/* Background gradient/glow effect */}
      <div className="absolute inset-0 bg-linear-to-br from-blue-50 via-white to-orange-50 opacity-50" />

      {/* Main content container */}
      <div className="lp-container relative z-20">
        <motion.div
          className="mx-auto max-w-4xl text-center md:-translate-y-20"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Main Headline */}
          <motion.h1
            className="lp-display mb-5"
            variants={itemVariants}
          >
            at <GooMorphMori /> Prep
            <br />
            everything is{" "}
            <SlotText
              text={rotatingWord}
              options={{ direction: wordIndex % 2 === 0 ? "up" : "down" }}
            />
            {""}!
          </motion.h1>

          {/* Subtext */}
          <motion.p
            className="lp-lede lp-lede--serif mx-auto mb-8 max-w-[36rem]"
            variants={itemVariants}
          >
            Mongolia’s first open Digital SAT platform. Practice with official
            College Board questions, structured open lessons, and curated prep
            books—100% free.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            className="flex items-center justify-center"
            variants={itemVariants}
          >
            <div className="flex flex-col items-center gap-1.5">
              <MagneticStartButton />
              <a
                href="/try"
                className="lp-press relative z-10 inline-flex min-h-11 items-center rounded-full bg-white px-5 text-[0.9375rem] font-medium text-neutral-800 shadow-[0_0_0_1px_rgba(0,0,0,0.1)]"
              >
                Try 5 questions
              </a>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* ILLUSTRATION */}
      <motion.div
        variants={textVariants}
        initial="hidden"
        animate="visible"
        className="absolute bottom-0 left-0 right-0 z-10 w-full pointer-events-none flex justify-center"
      >
        {/* Skeleton stays up until we know we're loaded OR failed */}
        {!imgLoaded && !imgError && (
          <div
            className="block mx-auto
            w-[210%] max-w-none aspect-[375/280] bg-neutral-100
            sm:w-[90%] sm:max-w-none sm:h-auto sm:aspect-[375/280] md:max-w-375
            animate-pulse
          "
          />
        )}

        {!imgError && (
          <img
            ref={imgRef}
            src="/overview/hero-illustration.avif"
            alt="Illustration"
            width="1200"
            height="800"
            loading="eager"
            decoding="async"
            fetchPriority="high"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
            className={`block mx-auto transition-opacity duration-700 ease-out
              w-[210%] max-w-none h-auto object-contain translate-y-[10%]
              sm:w-[90%] sm:max-w-none sm:h-auto sm:object-contain sm:translate-y-[6%] md:max-w-375
              ${imgLoaded ? "opacity-100" : "opacity-0 absolute"}
            `}
          />
        )}

        {/* Graceful fallback: previously an error left this whole region
            completely blank (both the skeleton and the <img> branches were
            false). Now we at least keep the layout height and show a subtle
            placeholder instead of a hole in the page. */}
        {imgError && (
          <div
            className="mx-auto flex items-center justify-center
            w-[210%] max-w-none aspect-[375/280] bg-neutral-50
            sm:w-[90%] sm:max-w-none sm:h-auto sm:aspect-[375/280] md:max-w-375
          "
            role="img"
            aria-label="Illustration failed to load"
          />
        )}

        <div className="absolute bottom-0 left-0 right-0 h-28 md:h-64 bg-linear-to-t from-white/90 from-30% via-white/80 via-60% to-transparent pointer-events-none" />
      </motion.div>

      {/* RENDER ISOLATED TICKER */}
      <LogoTicker />
    </section>
  );
}
