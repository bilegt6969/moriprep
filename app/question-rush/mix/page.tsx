"use client";

import { MixedSession } from "@/components/dsat/mixed-session";
import { CUSTOM_MIX_STORAGE_KEY } from "@/lib/dsat/daily-session";
import { parseMixParams } from "@/lib/dsat/mix-config";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function MixContent() {
  const sp = useSearchParams();
  const { config, id } = parseMixParams(new URLSearchParams(sp.toString()));
  const per = config.length / 2;
  return (
    <MixedSession
      // A new setup (new id) starts from scratch instead of reusing state.
      key={id}
      config={{
        title: "Mixed practice",
        perSection: per,
        storageKey: CUSTOM_MIX_STORAGE_KEY,
        tag: id,
        filters: {
          difficulties: config.difficulties,
          rwDomains: config.rwDomains,
          mathDomains: config.mathDomains,
        },
        loadingTitle: `Shuffling your ${config.length}…`,
        setupHref: "/question-rush?configure=mix",
      }}
    />
  );
}

/** Reading & Writing and Math together, from the "Both sections" setup. */
export default function MixedPracticePage() {
  return (
    <Suspense fallback={null}>
      <MixContent />
    </Suspense>
  );
}
