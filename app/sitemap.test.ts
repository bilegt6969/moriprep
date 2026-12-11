import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BLOG_POSTS } from "@/lib/blog-posts";
import sitemap from "./sitemap";

describe("sitemap", () => {
  it("lists every blog post the blog page can show", () => {
    const source = readFileSync(
      path.join(__dirname, "blog", "[id]", "page.tsx"),
      "utf8",
    );
    const postIds = [...source.matchAll(/^  "([a-z0-9-]+)": \{$/gm)].map(
      (match) => match[1],
    );

    expect(postIds.length).toBeGreaterThan(0);
    expect([...BLOG_POSTS].sort()).toEqual([...postIds].sort());
  });

  it("uses the www host for every URL", () => {
    for (const entry of sitemap()) {
      expect(entry.url.startsWith("https://www.moriprep.xyz")).toBe(true);
    }
  });
});
