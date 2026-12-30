import Navbar from "components/Heading/Navbar";
import type { ReactNode } from "react";
import CTA from "../components/CTA";
import { Footer } from "../components/Footer";

export default function ResearchLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar
        siteName="Mori Prep"
        categories={[
          { label: "Overview", href: "/overview" },
          { label: "Practice", href: "/question-rush" },
          { label: "Lessons", href: "/lessons" },
          { label: "Blog", href: "/blog" },
        ]}
        showBanner={false}
      />
      {children}
      <CTA />
      <Footer />
    </>
  );
}
