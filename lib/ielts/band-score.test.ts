import { describe, expect, it } from "vitest";
import { estimateBand, rawToBand } from "./band-score";

describe("rawToBand", () => {
  it("follows the published listening table at the boundaries", () => {
    expect(rawToBand("listening", 40)).toBe(9);
    expect(rawToBand("listening", 39)).toBe(9);
    expect(rawToBand("listening", 38)).toBe(8.5);
    expect(rawToBand("listening", 32)).toBe(7.5);
    expect(rawToBand("listening", 31)).toBe(7);
    expect(rawToBand("listening", 23)).toBe(6);
    expect(rawToBand("listening", 22)).toBe(5.5);
    expect(rawToBand("listening", 10)).toBe(4);
  });

  it("follows the published Academic Reading table, which differs from listening", () => {
    expect(rawToBand("reading", 33)).toBe(7.5);
    expect(rawToBand("listening", 33)).toBe(7.5);
    expect(rawToBand("reading", 32)).toBe(7);
    expect(rawToBand("listening", 32)).toBe(7.5);
    expect(rawToBand("reading", 26)).toBe(6);
    expect(rawToBand("listening", 26)).toBe(6.5);
    expect(rawToBand("reading", 15)).toBe(5);
  });

  it("clamps out-of-range scores", () => {
    expect(rawToBand("reading", -3)).toBe(0);
    expect(rawToBand("reading", 99)).toBe(9);
  });
});

describe("estimateBand", () => {
  it("is exact for a 40-question test", () => {
    expect(estimateBand("reading", 30, 40)).toEqual({ band: 7, scaled: false });
  });

  it("scales shorter tests to 40 and says so", () => {
    // 12/16 -> 30/40 -> band 7
    expect(estimateBand("reading", 12, 16)).toEqual({ band: 7, scaled: true });
  });

  it("returns 0 for an empty test", () => {
    expect(estimateBand("listening", 0, 0)).toEqual({ band: 0, scaled: false });
  });
});
