import { getLesson, LESSONS } from "@/lib/lessons";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SentenceBoundariesLesson from "components/lessons/sentence-boundaries";

const BODIES: Record<string, React.ComponentType> = {
  "sentence-boundaries": SentenceBoundariesLesson,
};

export function generateStaticParams() {
  return LESSONS.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const lesson = getLesson((await params).slug);
  if (!lesson) return {};
  return {
    title: `${lesson.title} · Lessons · Mori Prep`,
    description: lesson.summary,
    alternates: { canonical: `/lessons/${lesson.slug}` },
  };
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const Body = BODIES[slug];
  if (!getLesson(slug) || !Body) notFound();
  return <Body />;
}
