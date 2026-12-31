"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { BLOG_POST_LIST as blogPosts, toIsoDate } from "@/lib/blog-posts";
import { baseUrl } from "@/lib/utils";
import { JsonLd } from "components/json-ld";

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

const filters = ["All", "News", "Education", "Data Science", "EdTech", "AI"];

// One accent per category, from the app palette.
const CATEGORY_COLOR: Record<string, string> = {
  News: "#3784f4",
  Education: "#2fbf71",
  "Data Science": "#8b5cf6",
  EdTech: "#14b8c4",
  AI: "#ff6a1f",
};

export default function BlogPage() {
  const [activeFilter, setActiveFilter] = useState("All");

  const filteredPosts = blogPosts.filter(
    (post) => activeFilter === "All" || post.categories.includes(activeFilter),
  );

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Mori Prep Blog",
          description:
            "Latest news and updates from Mori Prep by Bilegt Amartuvshin and Gundsambuu Ganzil",
          url: `${baseUrl}/blog`,
          author: [
            {
              "@type": "Person",
              name: "Bilegt Amartuvshin",
              image: `${baseUrl}/people/bilegt-amartuvshin.jpg`,
            },
            {
              "@type": "Person",
              name: "Gundsambuu Ganzil",
              image: `${baseUrl}/people/Gundsambuu.png`,
            },
          ],
          blogPost: blogPosts.map((post) => ({
            "@type": "BlogPosting",
            headline: post.title,
            description: post.excerpt,
            datePublished: toIsoDate(post.date),
            url: `${baseUrl}/blog/${post.id}`,
            author: {
              "@type": "Organization",
              name: "Bytecode Team",
            },
          })),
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
                News, research and the thinking behind free test prep, from the
                Bytecode team.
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
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: color }}
                          aria-hidden="true"
                        />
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
                        <li
                          key={c}
                          className="flex items-center gap-1.5 text-[14px] text-[#6e6e76]"
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              background: CATEGORY_COLOR[c] ?? "#a1a1a8",
                            }}
                          />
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
