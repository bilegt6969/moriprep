"use client";

import { MixedSession } from "@/components/dsat/mixed-session";
import { DAILY_STORAGE_KEY } from "@/lib/dsat/daily-session";

/** 20 a day: 10 Reading & Writing + 10 Math, saved for the rest of the day. */
export default function DailyPracticePage() {
  return (
    <MixedSession
      config={{
        title: "Daily Mix",
        perSection: 10,
        storageKey: DAILY_STORAGE_KEY,
        loadingTitle: "Shuffling today\u2019s 20…",
      }}
    />
  );
}
