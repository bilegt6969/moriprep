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
