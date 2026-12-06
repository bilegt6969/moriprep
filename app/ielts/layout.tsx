"use client";

import { AppNavbar } from "components/Heading/app-navbar";

export default function IeltsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppNavbar>{children}</AppNavbar>;
}
