import { RESEARCH_PAPERS } from "@/lib/research-papers";
import type { Metadata } from "next";
import Link from "next/link";

const description =
  "Research by the people behind Mori Prep on learning data and online practice, explained in plain words with links to the full papers.";

export const metadata: Metadata = {
  title: "Research",
  description,
  alternates: { canonical: "https://www.moriprep.xyz/research" },
  openGraph: { title: "Research from Mori Prep", description, url: "https://www.moriprep.xyz/research", images: "/opengraph-image" },
};

// One accent per topic, from the app palette, as on the blog.
const TOPIC_COLOR: Record<string, string> = {
  Preprint: "#ff6a1f",
  "Learning analytics": "#3784f4",
  "Data cleaning": "#2fbf71",
};

export default function ResearchPage() {
  return (
    <main className="min-h-screen bg-white font-sans text-[#343433] selection:bg-[#D8ECFC] selection:text-[#008cff]">
      <div className="mx-auto max-w-[67rem] px-4 pt-20 sm:px-6 sm:pt-24">
        <header className="pb-6 pt-12 sm:pt-16 md:pt-20">
          <p className="mb-3 text-[14px] font-semibold tracking-[-0.005em] text-[#3784f4]">Research</p>
          <h1 className="text-[clamp(2.375rem,1.6rem+3.2vw,4rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-[#121212]">
            Research from Mori Prep.
          </h1>
          <p className="mt-4 max-w-[32rem] text-[17px] leading-[1.5] tracking-[-0.012em] text-[#6e6e76]">
            Studies on learning data and online practice, explained in plain words. Every page links to
            the full paper.
          </p>
        </header>

        <div className="flex flex-col">
          {RESEARCH_PAPERS.map((paper) => (
            <Link
              key={paper.slug}
              href={`/research/${paper.slug}`}
              className="group relative grid grid-cols-1 gap-4 border-b border-[#ececef] py-8 outline-none transition-colors duration-200 focus-visible:bg-[#f5f5f7] sm:gap-8 sm:py-12 md:grid-cols-[0.85fr_1.75fr_2.5fr] md:py-14"
            >
              <p className="text-[14px] leading-[20px] tracking-[-0.13px] text-[#6e6e76] sm:text-[15px] sm:leading-[22px]">
                {paper.date}
                <span className="mt-1 block md:hidden">{paper.topics.join(", ")}</span>
              </p>
              <div className="flex w-full flex-col items-start gap-3 sm:gap-[14px]">
                <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.025em] text-[#121212] transition-colors duration-200 group-hover:text-[#3784f4] sm:text-[23px]">
                  {paper.title}
                </h2>
                <ul className="hidden flex-wrap gap-x-3 gap-y-1 md:flex">
                  {paper.topics.map((topic) => (
                    <li key={topic} className="flex items-center gap-1.5 text-[14px] text-[#6e6e76]">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: TOPIC_COLOR[topic] ?? "#a1a1a8" }}
                      />
                      {topic}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="md:-mt-[3px]">
                <p className="text-[15px] leading-[22px] tracking-[-0.22px] text-[#494440] sm:text-[17px] sm:leading-[26px]">
                  {paper.excerpt}
                </p>
                <p className="mt-3 text-[14px] text-[#6e6e76]">
                  {paper.author.name}. {paper.status}.
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
