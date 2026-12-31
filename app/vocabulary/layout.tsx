import type { Metadata } from "next";
import type { ReactNode } from "react";
import LayoutShell from "./layout-shell";

export const metadata: Metadata = {
  title: "Digital SAT vocabulary flashcards",
  description:
    "Learn Digital SAT vocabulary with flashcard decks that bring words back when you are due to review them. Free.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <LayoutShell>{children}</LayoutShell>;
}
