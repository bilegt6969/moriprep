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
 * `official`: read straight from the published table (raw 10 and up).
 * `estimate`: below band 4, where IELTS publishes no table.
 */
export type BandBasis = "official" | "estimate";

/**
 * The band for a marked paper, or null when the paper is not a full
 * 40-question test. A band only means something for the full paper: scaling
 * a 13-question set up to 40 would invent precision it does not have.
 */
export function bandFor(
  module: Exclude<IeltsModule, "writing">,
  score: number,
  total: number,
): { band: number; basis: BandBasis } | null {
  if (total !== 40) return null;
  return {
    band: rawToBand(module, score),
    basis: score >= 10 ? "official" : "estimate",
  };
}

const tableFor = (module: Exclude<IeltsModule, "writing">) =>
  module === "listening" ? LISTENING_BANDS : ACADEMIC_READING_BANDS;

/** The raw scores (out of 40) that give a band: [lowest, highest]. */
export function rawRangeFor(
  module: Exclude<IeltsModule, "writing">,
  band: number,
): [number, number] | null {
  const table = tableFor(module);
  const i = table.findIndex(([, b]) => b === band);
  if (i < 0) return null;
  return [table[i][0], i === 0 ? 40 : table[i - 1][0] - 1];
}

/** How many more correct answers reach the next band up, if there is one. */
export function nextBand(
  module: Exclude<IeltsModule, "writing">,
  raw: number,
): { band: number; more: number } | null {
  const table = tableFor(module);
  const r = Math.max(0, Math.min(40, Math.floor(raw)));
  const i = table.findIndex(([min]) => r >= min);
  if (i <= 0) return null;
  const [min, band] = table[i - 1];
  return { band, more: min - r };
}
