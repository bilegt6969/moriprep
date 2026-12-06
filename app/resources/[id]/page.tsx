import { getLesson } from "@/lib/lessons";
import { permanentRedirect } from "next/navigation";

// Lessons used to be served from /resources/<anything>. They now live at
// /lessons/<slug>; keep old links working.
export default async function OldLessonRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  permanentRedirect(getLesson(id) ? `/lessons/${id}` : "/lessons/sentence-boundaries");
}
