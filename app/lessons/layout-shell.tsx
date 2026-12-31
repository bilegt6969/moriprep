"use client";

import { AppNavbar } from "components/Heading/app-navbar";
import { usePathname } from "next/navigation";

/**
 * /lessons (the catalog) lives inside the app shell like every other sidebar
 * page. A single lesson (/lessons/[slug]) is a reading view with its own
 * table-of-contents sidebar, so it renders without the app shell.
 */
export default function LessonsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (/^\/lessons\/[^/]+$/.test(pathname ?? "")) return <>{children}</>;
  return <AppNavbar>{children}</AppNavbar>;
}
