import { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Our story: Bilegt Amartuvshin and Gundsambuu Ganzil",
  description:
    "Meet Bilegt Amartuvshin and Gundsambuu Ganzil, the two Mongolian students who co-founded Mori Prep, a free Digital SAT preparation platform.",
};

export default function StoryLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
