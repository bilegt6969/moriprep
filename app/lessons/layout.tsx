import type { Metadata } from "next";
import type { ReactNode } from "react";
import LayoutShell from "./layout-shell";

export const metadata: Metadata = {
  title: {
    default: "Digital SAT lessons",
    template: "%s | Mori Prep",
  },
  description:
    "Short, hands-on Digital SAT lessons. Learn the rule for a skill, then practice it on real questions. Free.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <LayoutShell>{children}</LayoutShell>;
}
