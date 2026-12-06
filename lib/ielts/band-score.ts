import type { IeltsModule } from "@/types/ielts";

/**
 * Raw score (out of 40) -> band, from the conversion tables IELTS publishes
 * for Listening and Academic Reading (bands 4-9). Rows below band 4 are not
 * published; they are a conservative estimate.
 */
type Table = ReadonlyArray<readonly [minRaw: number, band: number]>;

const BELOW_FOUR: Table = [
  [8, 3.5],
  [6, 3],
  [4, 2.5],
  [2, 2],
  [1, 1],
  [0, 0],
];

export const LISTENING_BANDS: Table = [
  [39, 9],
  [37, 8.5],
  [35, 8],
  [32, 7.5],
  [30, 7],
  [26, 6.5],
  [23, 6],
  [18, 5.5],
  [16, 5],
  [13, 4.5],
  [10, 4],
  ...BELOW_FOUR,
];

export const ACADEMIC_READING_BANDS: Table = [
  [39, 9],
  [37, 8.5],
  [35, 8],
  [33, 7.5],
  [30, 7],
  [27, 6.5],
  [23, 6],
  [19, 5.5],
  [15, 5],
  [13, 4.5],
  [10, 4],
  ...BELOW_FOUR,
];

export function rawToBand(
  module: Exclude<IeltsModule, "writing">,
  raw: number,
): number {
  const table =
    module === "listening" ? LISTENING_BANDS : ACADEMIC_READING_BANDS;
  const r = Math.max(0, Math.min(40, Math.floor(raw)));
  return table.find(([min]) => r >= min)?.[1] ?? 0;
}

/**
 * Band for any test length. Tests with other than 40 questions are scaled to
 * 40 first, which is only an estimate, so `scaled` says when that happened.
 */
export function estimateBand(
  module: Exclude<IeltsModule, "writing">,
  score: number,
  total: number,
): { band: number; scaled: boolean } {
  if (!(total > 0)) return { band: 0, scaled: false };
  if (total === 40) return { band: rawToBand(module, score), scaled: false };
  return {
    band: rawToBand(module, Math.round((score / total) * 40)),
    scaled: true,
  };
}
