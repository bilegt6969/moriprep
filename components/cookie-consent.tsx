"use client";

import { cn } from "@/lib/cn";
import {
    CONSENT_COOKIE,
    getClientConsent,
    hasAnalyticsConsent,
    setClientConsent,
    type CookieConsentValue,
} from "@/lib/cookies/consent";
import Link from "next/link";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

const ENTER_MS = 350;
const EXIT_MS = 250;

type CookieConsentContextValue = {
  consent: CookieConsentValue | null;
  ready: boolean;
  hasAnalyticsConsent: boolean;
  accept: () => void;
  reject: () => void;
};

const CookieConsentContext = createContext<CookieConsentContextValue | null>(
  null,
);

export function useCookieConsent() {
  const context = useContext(CookieConsentContext);
  if (!context) {
    throw new Error(
      "useCookieConsent must be used within CookieConsentProvider",
    );
  }
  return context;
}

function CookieConsentBar({
  entered,
  onAccept,
  onReject,
}: {
  entered: boolean;
  onAccept: () => void;
  onReject: () => void;
}) {
  return (
    <div
      role="region"
      aria-label="Cookies"
      className={cn(
        "mp fixed inset-x-3 bottom-3 z-[110] mx-auto flex max-w-[38rem] flex-wrap items-center gap-x-5 gap-y-2.5 rounded-[20px] bg-white p-3 pl-4 font-sans shadow-[0_0_0_1px_var(--mp-line),0_8px_24px_rgb(0_0_0/0.08)] sm:flex-nowrap",
        "mb-[env(safe-area-inset-bottom)] transition-[opacity,transform] ease-out motion-reduce:transition-none",
        entered ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
      )}
      style={{ transitionDuration: `${entered ? ENTER_MS : EXIT_MS}ms` }}
    >
      <p className="min-w-0 basis-full text-[13px] leading-snug text-[var(--mp-muted)] sm:flex-1 sm:basis-0">
        We use cookies to keep you signed in and analytics to see how the site
        is used. Read our{" "}
        <Link
          href="/info/cookie-policy"
          className="text-[var(--mp-ink)] underline underline-offset-2"
        >
          Cookie Policy
        </Link>
        .
      </p>
      <div className="flex w-full shrink-0 gap-2 sm:w-auto">
        <button
          type="button"
          onClick={onReject}
          className="mp-btn mp-btn--soft mp-press flex-1"
        >
          Reject
        </button>
        <button
          type="button"
          onClick={onAccept}
          className="mp-btn mp-btn--ink mp-press flex-1"
        >
          Accept
        </button>
      </div>
    </div>
  );
}

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<CookieConsentValue | null>(null);
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    setConsent(getClientConsent());
    setReady(true);
  }, []);

  const needsBanner = ready && consent === null;

  useEffect(() => {
    if (!needsBanner) return;

    setMounted(true);
    const enterId = requestAnimationFrame(() => {
      requestAnimationFrame(() => setEntered(true));
    });

    return () => cancelAnimationFrame(enterId);
  }, [needsBanner]);

  useEffect(() => {
    if (!mounted) return;
    // Removed body overflow hidden to prevent blocking page scrolling
    // const prev = document.body.style.overflow;
    // document.body.style.overflow = "hidden";
    // return () => {
    //   document.body.style.overflow = prev;
    // };
  }, [mounted]);

  const resolveConsent = useCallback((value: CookieConsentValue) => {
    setEntered(false);

    window.setTimeout(() => {
      setClientConsent(value);
      setConsent(value);
      setMounted(false);
    }, EXIT_MS);
  }, []);

  const accept = useCallback(
    () => resolveConsent("accepted"),
    [resolveConsent],
  );
  const reject = useCallback(
    () => resolveConsent("rejected"),
    [resolveConsent],
  );

  const value = useMemo(
    () => ({
      consent,
      ready,
      hasAnalyticsConsent: hasAnalyticsConsent(consent),
      accept,
      reject,
    }),
    [accept, consent, ready, reject],
  );

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
      {mounted ? (
        <CookieConsentBar
          entered={entered}
          onAccept={accept}
          onReject={reject}
        />
      ) : null}
    </CookieConsentContext.Provider>
  );
}

export { CONSENT_COOKIE };
