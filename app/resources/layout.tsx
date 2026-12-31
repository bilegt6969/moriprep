import type { Metadata } from "next";
import type { ReactNode } from "react";
import LayoutShell from "./layout-shell";

export const metadata: Metadata = {
  title: "Digital SAT study guides and prep books",
  description:
    "Study guides, cheat sheets, prep books and practice tests for the Digital SAT, plus help with college applications.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <LayoutShell>{children}</LayoutShell>;
}
