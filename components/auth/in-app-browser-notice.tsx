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
    <div className="rounded-[20px] bg-[#f5f5f7] p-5 text-[14.5px] text-[#6e6e76]">
      <p className="font-medium text-neutral-900">Want to use Google?</p>
      <p className="mt-1 leading-relaxed">
        Google sign-in doesn’t work inside {app}. Open this page in Safari or
        Chrome, or use your email above.
      </p>
      <button
        type="button"
        onClick={copyLink}
        className="mp-btn mp-btn--white mp-press mt-4 w-full"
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
