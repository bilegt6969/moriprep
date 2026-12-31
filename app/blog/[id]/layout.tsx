import { getBlogPost, toIsoDate } from "@/lib/blog-posts";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const post = getBlogPost((await params).id);
  if (!post) return { title: "Post not found", robots: { index: false } };
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      type: "article",
      siteName: "Mori Prep",
      locale: "en_US",
      images: "/opengraph-image",
      publishedTime: toIsoDate(post.date),
    },
  };
}

export default function BlogPostLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
