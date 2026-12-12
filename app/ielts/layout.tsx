"use client";

import { AppNavbar } from "components/Heading/app-navbar";
import { usePathname } from "next/navigation";

export default function IeltsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // A paper (/ielts/module/book/test) takes the whole screen, like a
  // Question Rush session; the library and book pages keep the sidebar.
  const depth = (usePathname() ?? "").split("/").filter(Boolean).length;
  if (depth >= 4) return <>{children}</>;
  return <AppNavbar>{children}</AppNavbar>;
}
