import type { IeltsDraft } from "@/lib/ielts/attempts";
import type { IeltsModule, IeltsTestSummary, IeltsVolume } from "@/types/ielts";
import type { Hue } from "components/mp/kit";

export const MODULE_META: Record<IeltsModule, { label: string; hue: Hue }> = {
  reading: { label: "Reading", hue: "teal" },
  listening: { label: "Listening", hue: "purple" },
  writing: { label: "Writing", hue: "orange" },
};

/** 75 -> "1:15", 3600 -> "60:00". */
export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Bands print as 6.0, 6.5, 7.0. */
export const formatBand = (band: number) => band.toFixed(1);

/**
 * Passage titles as scraped can be ALL CAPS, start lowercase, or be a
 * placeholder ("Reading Test 2", "Passage 1"). Make them read like titles.
 */
export function prettyTitle(title: string): string {
  const t = title.trim();
  const letters = t.replace(/[^A-Za-z]/g, "");
  const shouted = letters.length > 3 && letters === letters.toUpperCase();
  const base = shouted
    ? t.toLowerCase().replace(/(^|[\s(“"‘'-])([a-z])/g, (_, p, c) => p + c.toUpperCase())
    : t;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

const PLACEHOLDER = /^(reading test|passage|section)\s+\d+$/i;

/** "Passage 2" and the like: a label, not a real title. */
export const isPlaceholder = (title: string) => PLACEHOLDER.test(title.trim());

/** A test's display name: its first real passage title. */
export function testTitle(t: { title: string; sectionTitles?: string[] }): string {
  if (!PLACEHOLDER.test(t.title.trim())) return prettyTitle(t.title);
  const real = t.sectionTitles?.find((s) => !PLACEHOLDER.test(s.trim()));
  return real ? prettyTitle(real) : t.title;
}

/** Passage titles, with placeholders dropped. */
export function passageTitles(sectionTitles: string[]): string[] {
  return sectionTitles.filter((s) => !PLACEHOLDER.test(s.trim())).map(prettyTitle);
}

export const testHref = (
  t: Pick<IeltsTestSummary, "module" | "volume" | "testNo">,
) => `/ielts/${t.module}/${t.volume}/${t.testNo}`;

const MODULE_ORDER: IeltsModule[] = ["reading", "listening", "writing"];

/** A book's page, opened on its first module that has tests. */
export function volumeHref(v: Pick<IeltsVolume, "number" | "modules">) {
  const m = MODULE_ORDER.find((x) => v.modules[x] > 0) ?? "reading";
  return `/ielts/${m}/${v.number}`;
}

/** Whole minutes left on a paused draft, rounded up. */
export function draftMinutesLeft(draft: IeltsDraft, durationMin: number) {
  const left = Math.max(0, durationMin * 60 - (draft.elapsedSec ?? 0));
  return Math.ceil(left / 60);
}
