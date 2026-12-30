"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

export function CopyButton({ text, children }: { text: string; children: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const Icon = state === "copied" ? Check : Copy;
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(text).then(
          () => setState("copied"),
          () => setState("failed"),
        )
      }
      className="inline-flex h-11 items-center gap-2 rounded-full bg-[#f5f5f7] px-5 text-[15px] font-semibold text-[#121212] outline-none transition-[background-color,transform] duration-150 hover:bg-[#ececef] focus-visible:ring-2 focus-visible:ring-[#3784f4] active:scale-[0.97]"
    >
      <Icon aria-hidden="true" className="h-4 w-4" />
      <span aria-live="polite">
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : children}
      </span>
    </button>
  );
}
