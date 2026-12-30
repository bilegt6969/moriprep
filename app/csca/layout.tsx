"use client";

import { AppNavbar } from "components/Heading/app-navbar";
import { usePathname } from "next/navigation";

export default function CscaLayout({ children }: { children: React.ReactNode }) {
  // A test takes the whole screen; the CSCA home keeps the sidebar.
  const inTest = (usePathname() ?? "").split("/").filter(Boolean).length > 1;
  return inTest ? <>{children}</> : <AppNavbar>{children}</AppNavbar>;
}
