"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";

function Arrow() {
  return (
    <svg width="18" height="15" viewBox="0 0 18 15" fill="none" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.94417 0.373474L17.2534 7.49997L9.94417 14.6265L8.7225 13.3735L13.8492 8.37497H0L0 6.62497L13.8492 6.62497L8.7225 1.62647L9.94417 0.373474Z"
        fill="currentColor"
      />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  9. Blog                                                                   */
/* -------------------------------------------------------------------------- */

const POSTS = [
  {
    slug: "closing-dsat-information-gap",
    title: "Closing the DSAT Information Gap in Mongolia",
    date: "13 May, 2026",
    excerpt:
      "Why Bytecode built Mori Prep as a non-profit open education initiative, so that financial status never stands between a Mongolian student and world-class higher education.",
    image: "/blog/closing-gap.png",
  },
  {
    slug: "integrating-college-board-question-bank",
    title: "Integrating the Official College Board Question Bank",
    date: "2 April, 2026",
    excerpt:
      "How we brought thousands of official Digital SAT practice questions, adaptive testing logic, and curated prep resources under one free dashboard built for student success.",
    image: "/blog/collegeboard.png",
  },
];

export function Blog() {
  return (
    <section className="fr-wrap" aria-labelledby="fr-blog-title">
      <div className="fr-blog fr-ruled">
        <h2 id="fr-blog-title" className="fr-title">
          The latest from Mori Prep
        </h2>
        <ul className="fr-blog__grid">
          {POSTS.map((post) => (
            <li key={post.slug}>
              <a href={`/blog/${post.slug}`} className="fr-blog__card block">
                <div className="fr-blog__img">
                  <img src={post.image} alt="" loading="lazy" />
                </div>
                <p className="fr-blog__date">Published {post.date}</p>
                <h3 className="fr-blog__title">{post.title}</h3>
                <p className="fr-p17 fr-blog__excerpt">{post.excerpt}</p>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  10. Details that matter                                                   */
/* -------------------------------------------------------------------------- */

function LiveCard() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-40px" });
  const reduce = useReducedMotion();
  const [n, setN] = useState(11);

  // Ticks only while visible, so it never runs off-screen.
  useEffect(() => {
    if (!inView || reduce) return;
    const t = window.setInterval(() => setN((v) => (v >= 20 ? 11 : v + 1)), 1600);
    return () => window.clearInterval(t);
  }, [inView, reduce]);

  return (
    <div ref={ref} className="relative w-[374px] max-w-[86%]">
      <div aria-hidden="true" className="fr-card absolute inset-x-5 -bottom-2 h-8 opacity-60" />
      <div className="fr-card relative flex items-center gap-3 px-3.5 py-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#018dff] text-[13px] font-semibold text-white">
          ALG
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-[#a8a5a2]">Practicing</p>
          <p className="truncate text-[16px] font-medium tracking-[-0.2px] text-[#121212]">
            Algebra <span className="text-[#c4c1bd]">›</span> Linear equations
          </p>
        </div>
        <div className="text-right">
          <p className="text-[13px] tabular-nums text-[#a8a5a2]">{n} of 20</p>
          <p className="text-[16px] font-medium tabular-nums tracking-[-0.2px] text-[#34c759]">
            ~ 84% correct
          </p>
        </div>
      </div>
    </div>
  );
}

function AnalyzingPill() {
  return (
    <div className="flex items-center gap-3 rounded-full bg-[#e3f2ff] px-6 py-4">
      <span className="fr-spinner" aria-hidden="true" />
      <span className="text-[19px] font-medium tracking-[-0.3px] text-[#018dff]">
        Checking your mistakes
      </span>
    </div>
  );
}

function BookmarkRows() {
  const [starred, setStarred] = useState<Record<string, boolean>>({ Grammar: true });
  const rows = [
    ["A", "Algebra", "45 questions", "88% avg", "+12%", "#121212"],
    ["G", "Grammar", "32 questions", "76% avg", "+8%", "#018dff"],
  ];
  return (
    <div className="flex w-[374px] max-w-[86%] flex-col gap-2">
      {rows.map(([letter, name, count, avg, delta, bg]) => {
        const on = !!starred[name];
        return (
          <div key={name} className="fr-card flex items-center gap-3 px-3.5 py-2.5">
            <span
              className="grid h-9 w-9 place-items-center rounded-[10px] text-[14px] font-semibold text-white"
              style={{ background: bg }}
            >
              {letter}
            </span>
            <div className="flex-1">
              <p className="text-[15px] font-medium tracking-[-0.13px] text-[#121212]">{name}</p>
              <p className="text-[12px] text-[#a8a5a2]">{count}</p>
            </div>
            <button
              type="button"
              aria-pressed={on}
              aria-label={`${on ? "Remove" : "Add"} ${name} bookmark`}
              onClick={() => setStarred((s) => ({ ...s, [name]: !on }))}
              className="fr-press grid h-9 w-9 place-items-center rounded-full"
            >
              <motion.span
                animate={{ scale: on ? [1, 1.25, 1] : 1 }}
                transition={{ duration: 0.3 }}
              >
                <Star
                  className="h-[18px] w-[18px]"
                  strokeWidth={2}
                  style={{ color: on ? "#ffbe4c" : "#d4d1cd" }}
                  fill={on ? "#ffbe4c" : "none"}
                />
              </motion.span>
            </button>
            <div className="w-16 text-right">
              <p className="text-[14px] font-medium tabular-nums text-[#121212]">{avg}</p>
              <p className="text-[12px] tabular-nums text-[#34c759]">{delta}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DomainGrid() {
  const domains = [
    ["Information & Ideas", "R&W", "#3784f4", "#eef5ff"],
    ["Craft & Structure", "R&W", "#121212", "#f3f2f0"],
    ["Expression", "R&W", "#ca9230", "#fff6e3"],
    ["Algebra", "Math", "#34c759", "#ecfaef"],
    ["Advanced Math", "Math", "#3784f4", "#eef5ff"],
    ["Geometry", "Math", "#ff5310", "#fff1eb"],
  ];
  return (
    <div className="grid w-[374px] max-w-[86%] grid-cols-3 gap-2">
      {domains.map(([name, section, color, bg]) => (
        <div key={name} className="rounded-[10px] p-2.5" style={{ background: bg }}>
          <span className="block h-2 w-2 rounded-full" style={{ background: color }} />
          <p className="mt-2 text-[12px] font-semibold leading-tight" style={{ color }}>
            {name}
          </p>
          <p className="mt-0.5 text-[11px] text-[#a8a5a2]">{section}</p>
        </div>
      ))}
    </div>
  );
}

const DETAILS = [
  {
    title: "Track Progress In Real-Time",
    body: "Accuracy, pacing, and weak spots update as you practice. No waiting and no guesswork about where you stand.",
    visual: <LiveCard />,
  },
  {
    title: "Never Miss A Weak Spot",
    body: "The moment a topic starts dragging your score down, it is flagged, so you know exactly what to review next.",
    visual: <AnalyzingPill />,
  },
  {
    title: "Organise Your Practice",
    body: "Sort questions by domain, topic, or difficulty. Star the ones you want to revisit and clear out what you have mastered.",
    visual: <BookmarkRows />,
  },
  {
    title: "See Everything Clearly",
    body: "One view for every domain in Reading and Writing and in Math, with a clean breakdown of where you stand in each.",
    visual: <DomainGrid />,
  },
];

export function Details() {
  return (
    <section className="fr-wrap" aria-labelledby="fr-details-title">
      <div className="fr-details fr-ruled">
        <div className="fr-details__grid">
          <div className="fr-details__head">
            <h2 id="fr-details-title" className="fr-title">
              Details that matter.
            </h2>
            <p className="fr-lede" style={{ marginTop: 26 }}>
              We sweat the details, no matter how small.
            </p>
          </div>
          <ul className="fr-details__list">
            {DETAILS.map((d) => (
              <li key={d.title}>
                <div className="fr-panel fr-details__panel">{d.visual}</div>
                <p className="fr-details__eyebrow">{d.title}</p>
                <p className="fr-lede fr-details__body">{d.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  11. Universities (in the place of family.co's testimonials)               */
/* -------------------------------------------------------------------------- */

const SCHOOLS = [
  ["harvard.png", "Harvard University", "Cambridge, United States"],
  ["mit.avif", "MIT", "Cambridge, United States"],
  ["stanford.png", "Stanford University", "Stanford, United States"],
  ["yale.avif", "Yale University", "New Haven, United States"],
  ["princeton.png", "Princeton University", "Princeton, United States"],
  ["1.png", "Yonsei University", "Seoul, South Korea"],
  ["2.png", "KAIST", "Daejeon, South Korea"],
  ["3.png", "Reed College", "Portland, United States"],
  ["4.png", "Sewanee", "Sewanee, United States"],
  ["5.png", "Case Western Reserve", "Cleveland, United States"],
  ["6.png", "Wake Forest University", "Winston-Salem, United States"],
  ["7.png", "NYU Shanghai", "Shanghai, China"],
  ["8.png", "University of Toronto", "Toronto, Canada"],
  ["9.png", "Duke Kunshan University", "Kunshan, China"],
];

function SchoolRow({ items, reverse }: { items: string[][]; reverse?: boolean }) {
  const card = (s: string[], hidden: boolean) => (
    <li key={(hidden ? "b-" : "a-") + s[0]} className="fr-uni" aria-hidden={hidden || undefined}>
      <img className="fr-uni__logo" src={`/schools/${s[0]}`} alt="" loading="lazy" />
      <div className="min-w-0">
        <p className="fr-uni__name truncate">{s[1]}</p>
        <p className="fr-uni__where truncate">{s[2]}</p>
      </div>
    </li>
  );
  return (
    <ul className={`fr-marquee ${reverse ? "fr-marquee--rev" : ""}`}>
      {items.map((s) => card(s, false))}
      {items.map((s) => card(s, true))}
    </ul>
  );
}

export function Friends() {
  return (
    <section className="fr-friends" aria-labelledby="fr-friends-title">
      <div className="fr-wrap">
        <div className="fr-friends__head">
          <div>
            <h2 id="fr-friends-title" className="fr-title">
              Friends of Mori
            </h2>
            <p className="fr-lede" style={{ marginTop: 26 }}>
              Where students who practiced with us were admitted.
            </p>
          </div>
          <a
            href="https://instagram.com/moriprep.xyz"
            target="_blank"
            rel="noopener noreferrer"
            className="fr-arrowlink"
            style={{ color: "#121212" }}
          >
            Follow Mori Prep
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M3 11 11 3M5 3h6v6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </div>
      <div className="fr-friends__rows">
        <SchoolRow items={SCHOOLS.slice(0, 7)} />
        <SchoolRow items={SCHOOLS.slice(7)} reverse />
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  12. FAQ                                                                   */
/* -------------------------------------------------------------------------- */

const FAQS = [
  [
    "Is Mori Prep really 100% free?",
    "Yes. Mori Prep is a non-profit open education initiative under Bytecode. There are no subscriptions, paywalls, or hidden fees.",
  ],
  [
    "Are the questions aligned with the official Digital SAT?",
    "Yes. Practice uses the College Board DSAT Question Bank, with official domain classifications, timing, and adaptive module structure.",
  ],
  [
    "What study materials are included?",
    "Thousands of official questions, full-length practice tests, Reading, Writing, and Math strategy lessons, formula sheets, and curated prep books.",
  ],
];

function FaqItem({ q, a, i }: { q: string; a: string; i: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fr-faq__item" data-open={open}>
      <h3>
        <button
          type="button"
          className="fr-faq__q"
          aria-expanded={open}
          aria-controls={`fr-faq-${i}`}
          id={`fr-faq-q-${i}`}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="fr-faq__plus" aria-hidden="true" />
          {q}
        </button>
      </h3>
      <div className="fr-faq__a" id={`fr-faq-${i}`} role="region" aria-labelledby={`fr-faq-q-${i}`}>
        <div inert={!open}>
          <p className="fr-p17">{a}</p>
        </div>
      </div>
    </div>
  );
}

export function Faq() {
  return (
    <section className="fr-wrap" aria-labelledby="fr-faq-title">
      <div className="fr-faq fr-ruled">
        <div className="fr-faq__grid">
          <h2 id="fr-faq-title" className="fr-title">
            Frequently Asked
            <br />
            Questions
          </h2>
          <div>
            {FAQS.map(([q, a], i) => (
              <FaqItem key={q} q={q} a={a} i={i} />
            ))}
            <a href="/faq" className="fr-arrowlink fr-faq__more">
              See More FAQs
              <Arrow />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  13. CTA + 14. Footer                                                      */
/* -------------------------------------------------------------------------- */

export function Cta() {
  return (
    <section className="fr-cta" aria-labelledby="fr-cta-title">
      <div className="fr-wrap fr-cta__grid">
        <div>
          <h2 id="fr-cta-title" className="fr-title">
            Explore Mori Prep
          </h2>
          <p className="fr-p17 fr-cta__lede">
            Mori Prep is Mongolia’s first open Digital SAT platform, built by
            Bytecode to make university preparation free for everyone.
          </p>
          <a href="/question-rush" className="fr-arrowlink fr-cta__link">
            Start practicing free
            <Arrow />
          </a>
        </div>
        <img
          src="/character/moriprep.png"
          alt=""
          className="fr-cta__art"
          loading="lazy"
          width={1536}
          height={1024}
        />
      </div>
    </section>
  );
}

const FOOTER = [
  ["Product", [["Practice", "/question-rush"], ["Practice Tests", "/practice-test"], ["Vocabulary", "/vocabulary"], ["Leaderboard", "/leaderboard"]]],
  ["Resources", [["Lessons", "https://lessons.moriprep.xyz/lessons"], ["Blog", "/blog"], ["FAQs", "/faq"], ["Resources", "/resources"]]],
  ["Company", [["Contact", "/contact"], ["Privacy", "/privacy"], ["Terms", "/terms"]]],
] as const;

export function Footer() {
  return (
    <footer className="fr-footer">
      <div className="fr-wrap fr-footer__grid">
        <a href="/" className="fr-footer__logo" aria-label="Mori Prep home">
          <img src="/logo/logo.png" alt="" width={32} height={10} className="opacity-70 grayscale" />
        </a>
        {FOOTER.map(([heading, links]) => (
          <div key={heading}>
            <h5>{heading}</h5>
            <ul>
              {links.map(([label, href]) => (
                <li key={label}>
                  <a href={href}>{label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="fr-footer__right">
          <p>© 2026 Mori Prep. Powered by Bytecode.</p>
          <div className="fr-footer__icons">
            <a href="https://instagram.com/moriprep.xyz" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16ZM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.2-4.35-2.62-6.78-6.98-6.98C15.67.01 15.26 0 12 0Zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.41-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88Z" />
              </svg>
            </a>
            <a href="https://www.linkedin.com/company/bytecodemn" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13Zm1.78 13.02H3.56V9h3.56v11.45ZM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
