/** Volume numbers below this are Cambridge IELTS books; see data/ielts/index.ts. */
export const ORIGINALS_VOLUME = 100;

export type VolumeSeries = "cambridge" | "original";

export function volumeInfo(number: number): {
  series: VolumeSeries;
  title: string;
  shortTitle: string;
} {
  if (number === ORIGINALS_VOLUME) {
    return {
      series: "original",
      title: "Mori Prep Originals",
      shortTitle: "Originals",
    };
  }
  return {
    series: "cambridge",
    title: `Cambridge IELTS ${number}`,
    shortTitle: `Book ${number}`,
  };
}
