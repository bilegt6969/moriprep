"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import Script from "next/script";

const customEase = [0.16, 1, 0.3, 1] as const;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
};

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: customEase },
  },
};

const blogPosts = [
  {
    id: "beyond-the-sat-accessible-university-preparation",
    title:
      "Beyond the SAT: Making IELTS and Mongolia's Entrance Exam Preparation Accessible to Everyone",
    excerpt:
      "Mori Prep is expanding beyond the Digital SAT to bring IELTS and Mongolia's national university entrance exam preparation into one accessible platform.",
    date: "27 November, 2026",
    categories: ["News", "Education"],
  },
  {
    id: "building-an-ai-tutor-for-digital-sat",
    title:
      "Building an AI Tutor for the Digital SAT: What We’re Learning at Mori Prep",
    excerpt:
      "Mori Prep is building an AI tutor for Digital SAT preparation. We explain how it works, why it checks its own answers, and what still isn’t ready.",
    date: "21 November, 2026",
    categories: ["News", "Education", "AI"],
  },
  {
    id: "rethinking-educational-technology-mongolia",
    title:
      "From Digital Classrooms to Better Learning: Rethinking Educational Technology in Mongolia",
    excerpt:
      "Are digital learning tools actually helping Mongolian students learn better, and how can we measure that? We explore how educational technology, data science, and research can make digital education more effective and equitable.",
    date: "7 November, 2026",
    categories: ["News", "Education", "EdTech", "Data Science"],
  },
  {
    id: "data-science-equitable-learning",
    title:
      "Beyond Free SAT Prep: Can Data Science Make Learning More Equitable?",
    excerpt:
      "Making education free is a good place to start. But what happens after a student gains access to it? We explore how learning analytics and data science can help make free educational resources more effective for the students who need them most.",
    date: "12 October, 2026",
    categories: ["News", "Education", "Data Science"],
  },
  {
    id: "closing-dsat-information-gap",
    title: "Closing the DSAT Information Gap in Mongolia",
    excerpt:
      "Mongolian students are not lacking ability. They are lacking equal access to information. And Mori Prep is Bytecode's attempt to remove money as the bridge across that gap. Learn how we're building a non-profit SAT preparation infrastructure to ensure financial status never stands between a Mongolian student and world-class higher education.",
    date: "13 May, 2026",
    categories: ["News", "Education"],
  },
  {
    id: "integrating-college-board-question-bank",
    title: "Integrating the Official College Board Question Bank",
    excerpt:
      "How we brought thousands of official Digital SAT practice questions, multi-stage adaptive testing logic, and curated prep resources under one seamless, 100% free dashboard built for student success.",
    date: "2 April, 2026",
    categories: ["News", "Education"],
  },
];

const filters = ["All", "News", "Education", "Data Science", "EdTech", "AI"];

// One accent per category, from the app palette.
const CATEGORY_COLOR: Record<string, string> = {
  News: "#3784f4",
  Education: "#2fbf71",
  "Data Science": "#8b5cf6",
  EdTech: "#14b8c4",
  AI: "#ff6a1f",
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// "27 November, 2026" -> "2026-11-27" (schema.org wants ISO 8601 dates).
function toIsoDate(date: string) {
  const m = /^(\d{1,2}) (\w+), (\d{4})$/.exec(date.trim());
  const month = m ? MONTHS.indexOf(m[2]) : -1;
  if (!m || month < 0) return undefined;
  return `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

export default function BlogPage() {
  const [activeFilter, setActiveFilter] = useState("All");

  const filteredPosts = blogPosts.filter(
    (post) => activeFilter === "All" || post.categories.includes(activeFilter),
  );

  return (
    <>
      <Script
        id="blog-structured-data"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Blog",
            name: "Mori Prep Blog",
            description:
              "Latest news and updates from Mori Prep by Bilegt Amartuvshin and Gundsambuu Ganzil",
            url: "https://moriprep.xyz/blog",
            author: [
              {
                "@type": "Person",
                name: "Bilegt Amartuvshin",
                image: "https://moriprep.xyz/people/bilegt-amartuvshin.jpg",
              },
              {
                "@type": "Person",
                name: "Gundsambuu Ganzil",
                image: "https://moriprep.xyz/people/Gundsambuu.png",
              },
            ],
            blogPost: blogPosts.map((post) => ({
              "@type": "BlogPosting",
              headline: post.title,
              description: post.excerpt,
              datePublished: toIsoDate(post.date),
              url: `https://moriprep.xyz/blog/${post.id}`,
              author: {
                "@type": "Organization",
                name: "Bytecode Team",
              },
            })),
          }),
        }}
      />
      <main className="min-h-screen bg-white text-[#343433] font-sans selection:bg-[#D8ECFC] selection:text-[#008cff]">
        <div className="max-w-[67rem] mx-auto px-4 sm:px-6 pt-20 sm:pt-24">
          {/* Header Section */}
          <div className="flex flex-col gap-6 pb-6 pt-12 sm:pt-16 md:flex-row md:items-end md:justify-between md:pt-20">
            <div className="flex flex-col">
              <p className="mb-3 text-[14px] font-semibold tracking-[-0.005em] text-[#3784f4]">
                Blog
              </p>
              <h1 className="text-[clamp(2.375rem,1.6rem+3.2vw,4rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-[#121212]">
                Notes from Mori Prep.
              </h1>
              <p className="mt-4 max-w-[30rem] text-[17px] leading-[1.5] tracking-[-0.012em] text-[#6e6e76]">
                News, research and the thinking behind free test prep, from the Bytecode team.
              </p>
            </div>

            <ul
              className="m-0 flex list-none flex-wrap gap-2 p-0 md:max-w-[46%] md:justify-end"
              aria-label="Filter posts by category"
            >
              {filters.map((filter) => {
                const on = activeFilter === filter;
                const color = CATEGORY_COLOR[filter];
                return (
                  <li key={filter}>
                    <button
                      type="button"
                      onClick={() => setActiveFilter(filter)}
                      aria-pressed={on}
                      className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[14px] font-semibold outline-none transition-[background-color,color,transform] duration-150 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-[#3784f4] ${
                        on
                          ? "bg-[#121212] text-white"
                          : "bg-[#f5f5f7] text-[#6e6e76] hover:bg-[#ececef] hover:text-[#121212]"
                      }`}
                    >
                      {color && (
                        <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden="true" />
                      )}
                      {filter}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Blog List Section */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col"
          >
            {filteredPosts.map((post) => (
              <motion.div key={post.id} variants={fadeInUp}>
                <Link
                  href={`/blog/${post.id}`}
                  className="group relative grid grid-cols-1 gap-4 border-b border-[#ececef] py-8 outline-none transition-colors duration-200 focus-visible:bg-[#f5f5f7] sm:gap-8 sm:py-12 md:grid-cols-[0.85fr_1.75fr_2.5fr] md:py-14"
                >
                  {/* Column 1: Date */}
                  <p className="text-[14px] sm:text-[15px] font-normal leading-[20px] sm:leading-[22px] tracking-[-0.13px] text-[#848281]">
                    {post.date}
                    <span className="md:hidden block mt-1">
                      <span className="mr-1">•</span>{" "}
                      {post.categories.join(", ")}
                    </span>
                  </p>

                  {/* Column 2: Title & Category */}
                  <div className="flex flex-col justify-start items-start gap-3 sm:gap-[14px] w-full">
                    <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.025em] text-[#121212] transition-colors duration-200 group-hover:text-[#3784f4] sm:text-[23px]">
                      {post.title}
                    </h2>
                    <ul className="hidden flex-wrap gap-x-3 gap-y-1 md:flex">
                      {post.categories.map((c) => (
                        <li key={c} className="flex items-center gap-1.5 text-[14px] text-[#6e6e76]">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: CATEGORY_COLOR[c] ?? "#a1a1a8" }} />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Column 3: Excerpt */}
                  <div className="relative md:-top-[3px] overflow-hidden text-ellipsis">
                    <p className="text-[15px] sm:text-[17px] font-normal leading-[22px] sm:leading-[26px] tracking-[-0.22px] text-[#494440] line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </main>
    </>
  );
}
