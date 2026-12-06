/**
 * Words as IELTS examiners count them: anything between spaces, so a
 * hyphenated word or a number is one word, and stray punctuation is not.
 */
export function countEssayWords(text: string): number {
  return String(text ?? "")
    .trim()
    .split(/\s+/)
    .filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
}

/** What to check in your own essay before comparing it with a model answer. */
export const SELF_CHECK: Record<"task1" | "task2", string[]> = {
  task1: [
    "An overview sentence states the main trends or biggest differences.",
    "Key features are reported with figures from the table or chart.",
    "Comparisons are made where they are relevant.",
    "No opinions or causes are added that the data does not show.",
  ],
  task2: [
    "Your position is clear in the introduction and kept to the end.",
    "Each body paragraph develops one main idea with an example.",
    "Ideas are linked with a range of connectives, not just 'and' and 'but'.",
    "The conclusion sums up your view without adding new points.",
  ],
};
