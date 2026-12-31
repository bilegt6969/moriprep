import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BANK_COUNTS } from "./public-intro";

function countByDomain(file: string) {
  const questions: { domain: string }[] = JSON.parse(
    readFileSync(path.join(process.cwd(), "public", "data", file), "utf8"),
  );
  const counts: Record<string, number> = {};
  for (const { domain } of questions) counts[domain] = (counts[domain] ?? 0) + 1;
  return counts;
}

describe("BANK_COUNTS", () => {
  it("matches the question files", () => {
    expect(countByDomain("questions.json")).toEqual(BANK_COUNTS.rw);
    expect(countByDomain("math_questions.json")).toEqual(BANK_COUNTS.math);
  });
});
