import type { Metadata } from "next";
import type { ReactNode } from "react";
import LayoutShell from "./layout-shell";

export const metadata: Metadata = {
  title: "Digital SAT practice tests",
  description:
    "Full Digital SAT practice tests with timed Reading and Writing and Math modules. Free.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <LayoutShell>{children}</LayoutShell>;
}
