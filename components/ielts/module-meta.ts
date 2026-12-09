import type { IeltsModule } from "@/types/ielts";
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
