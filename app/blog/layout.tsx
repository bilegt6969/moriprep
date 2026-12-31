import { Metadata } from "next";
import { ReactNode } from "react";
import Navbar from "components/Heading/Navbar";
import CTA from "../components/CTA";
import { Footer } from "../components/Footer";

export const metadata: Metadata = {
  title: {
    default: "Blog",
    template: "%s | Mori Prep",
  },
  description:
    "News, research and the thinking behind free test prep in Mongolia, from the team behind Mori Prep.",
};

export default function BlogLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar
        siteName="Mori Prep"
        categories={[
          { label: "Overview", href: "/overview" },
          { label: "Practice", href: "/question-rush" },
          {
            label: "Lessons",
            href: "/lessons",
          },
          { label: "Analytics", href: "/analytics" },
        ]}
        showBanner={false}
      />
      {children}
      <CTA />
      <Footer />
    </>
  );
}
