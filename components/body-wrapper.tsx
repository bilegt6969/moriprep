"use client";

import { Analytics } from "@vercel/analytics/next";
import { AuthSessionSync } from "components/auth/auth-session-sync";
import { CookieConsentProvider } from "components/cookie-consent";
import { PageTransition } from "components/page-transition";
import { Providers } from "components/providers/tooltip-provider";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

export function BodyWrapper({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  // Don't apply page transition on practice pages (single-page app experience)
  // or landing page (to keep navbar sticky)
  // or blog pages (to keep navbar sticky)
  // or info pages (to keep navbar sticky)
  // or contact page (to keep navbar sticky)
  // or lesson pages (to keep the lesson sidebar fixed)
  const shouldTransition =
    !pathname?.startsWith("/question-rush") &&
    pathname !== "/" &&
    !pathname?.startsWith("/blog") &&
    !pathname?.startsWith("/info") &&
    pathname !== "/contact" &&
    pathname !== "/lessons" &&
    !pathname?.match(/^\/resources\/[^/]+$/);

  return (
    <>
      <Providers>
        <CookieConsentProvider>
          <AuthSessionSync />
          {shouldTransition ? (
            <PageTransition>
              <main>{children}</main>
            </PageTransition>
          ) : (
            <main>{children}</main>
          )}
        </CookieConsentProvider>
      </Providers>
      <Analytics />
    </>
  );
}
