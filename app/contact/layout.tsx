import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Get in touch with the Mori Prep team with a question or about a partnership.",
};

export default function ContactLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
