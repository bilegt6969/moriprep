import { BodyWrapper } from "components/body-wrapper";
import { SKIP_INTRO_SCRIPT } from "lib/public-intro";
import { baseUrl } from "lib/utils";
import type { Metadata } from "next";
import { ReactNode } from "react";
import "./globals.css";

const { SITE_NAME } = process.env;

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "Mori Prep - Free Digital SAT practice and lessons",
    template: `%s | Mori Prep`,
  },
  description:
    "Mongolia's first open Digital SAT platform. Practice with official College Board questions, take full practice tests and learn each skill, 100% free.",
  authors: [{ name: "Bilegt Amartuvshin" }, { name: "Gundsambuu Ganzil" }],
  robots: {
    follow: true,
    index: true,
  },
  alternates: {
    // "./" resolves to the page being rendered, so each page names itself.
    // A fixed "/" here would tell search engines every page is a copy of home.
    canonical: "./",
  },
  icons: {
    icon: [
      { url: "/favicon/favicon.ico", sizes: "any" },
      { url: "/favicon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      {
        url: "/favicon/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
    apple: "/favicon/apple-touch-icon.png",
  },
  manifest: "/favicon/site.webmanifest",
  // Title, description and image are filled in from each page's own metadata
  // and app/opengraph-image.tsx.
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Mori Prep",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>{/* Fonts are loaded via next/font/google */}</head>
      <body
        className="bg-background text-foreground antialiased selection:bg-gray-200 selection:text-black dark:selection:bg-gray-700 dark:selection:text-white"
        style={{ fontFamily: "Geist Sans, system-ui, sans-serif" }}
      >
        <script dangerouslySetInnerHTML={{ __html: SKIP_INTRO_SCRIPT }} />
        <BodyWrapper>{children}</BodyWrapper>
      </body>
    </html>
  );
}
