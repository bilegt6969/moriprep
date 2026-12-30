"use client";

import { inAppBrowserName } from "@/lib/auth/in-app-browser";
import { useEffect, useState } from "react";

/** The app whose built-in browser this is, or null in a normal browser. */
export function useInAppBrowser(): string | null {
  const [app, setApp] = useState<string | null>(null);
  useEffect(() => setApp(inAppBrowserName(navigator.userAgent)), []);
  return app;
}

/** Shown in place of the Google button, which can't work in these browsers. */
export function InAppBrowserNotice({ app }: { app: string }) {
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  };

  return (
    <div className="mt-8 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-600">
      <p className="font-medium text-neutral-900">Want to use Google?</p>
      <p className="mt-1 leading-relaxed">
        Google sign-in doesn’t work inside {app}. Open this page in Safari or
        Chrome, or use your email above.
      </p>
      <button
        type="button"
        onClick={copyLink}
        className="mt-3 w-full rounded-full border border-neutral-200 bg-white px-5 py-2.5 font-medium text-neutral-900 transition-colors hover:bg-neutral-100"
      >
        {copied === "yes" ? "Link copied" : "Copy link"}
      </button>
      {copied === "failed" && (
        <p role="alert" className="mt-2 text-red-600">
          Couldn’t copy. Type www.moriprep.xyz in your browser instead.
        </p>
      )}
    </div>
  );
}
