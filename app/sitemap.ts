import { BLOG_POSTS } from "@/lib/blog-posts";
import { RESEARCH_PAPERS } from "@/lib/research-papers";
import { LESSONS } from "@/lib/lessons";
import { MetadataRoute } from "next";

// The canonical host: moriprep.xyz redirects here, so search engines should
// be given these URLs directly.
const BASE_URL = "https://www.moriprep.xyz";

type Entry = [
  path: string,
  frequency: "daily" | "weekly" | "monthly",
  priority: number,
];

// Public pages only: pages that need an account (history, analytics,
// leaderboard, account) give search engines nothing to index.
const PAGES: Entry[] = [
  ["", "daily", 1],
  ["/question-rush", "weekly", 0.9],
  ["/practice-test", "weekly", 0.9],
  ["/lessons", "weekly", 0.9],
  ["/resources", "weekly", 0.8],
  ["/vocabulary", "weekly", 0.8],
  ["/ielts", "weekly", 0.8],
  ["/csca", "weekly", 0.8],
  ["/try", "monthly", 0.8],
  ["/blog", "weekly", 0.7],
  ["/research", "monthly", 0.7],
  ["/info/story", "monthly", 0.5],
  ["/contact", "monthly", 0.4],
  ["/privacy", "monthly", 0.2],
  ["/terms", "monthly", 0.2],
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    ...PAGES.map(([path, changeFrequency, priority]) => ({
      url: `${BASE_URL}${path}`,
      lastModified,
      changeFrequency,
      priority,
    })),
    ...LESSONS.map((lesson) => ({
      url: `${BASE_URL}/lessons/${lesson.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...BLOG_POSTS.map((slug) => ({
      url: `${BASE_URL}/blog/${slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...RESEARCH_PAPERS.map((paper) => ({
      url: `${BASE_URL}/research/${paper.slug}`,
      lastModified: new Date(paper.isoDate),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
