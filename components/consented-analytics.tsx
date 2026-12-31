"use client";

import { Analytics } from "@vercel/analytics/next";
import { useCookieConsent } from "@/components/cookie-consent";

/** Vercel Analytics, loaded only after someone accepts in the cookie bar. */
export function ConsentedAnalytics() {
  return useCookieConsent().hasAnalyticsConsent ? <Analytics /> : null;
}
