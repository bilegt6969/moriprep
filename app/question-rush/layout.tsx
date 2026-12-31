import type { Metadata } from "next";
import type { ReactNode } from "react";
import LayoutShell from "./layout-shell";

export const metadata: Metadata = {
  title: "Question Rush: official Digital SAT question practice",
  description:
    "Practice official College Board Digital SAT questions for Math and Reading and Writing, sorted by domain and skill. Free.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <LayoutShell>{children}</LayoutShell>;
}
