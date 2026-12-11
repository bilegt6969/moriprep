import { describe, expect, it } from "vitest";
import { bandFor, nextBand, rawRangeFor, rawToBand } from "./band-score";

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

describe("bandFor", () => {
  it("reads a full 40-question paper from the published table", () => {
    expect(bandFor("reading", 30, 40)).toEqual({ band: 7, basis: "official" });
    expect(bandFor("listening", 10, 40)).toEqual({ band: 4, basis: "official" });
  });

  it("marks bands below 4 as estimates, since none are published", () => {
    expect(bandFor("reading", 9, 40)).toEqual({ band: 3.5, basis: "estimate" });
  });

  it("gives no band for a short practice set", () => {
    expect(bandFor("reading", 12, 16)).toBeNull();
    expect(bandFor("listening", 0, 0)).toBeNull();
  });
});

describe("rawRangeFor and nextBand", () => {
  it("gives the raw range behind a band", () => {
    expect(rawRangeFor("reading", 7)).toEqual([30, 32]);
    expect(rawRangeFor("listening", 9)).toEqual([39, 40]);
    expect(rawRangeFor("reading", 4)).toEqual([10, 12]);
  });

  it("says how far the next band is", () => {
    expect(nextBand("reading", 30)).toEqual({ band: 7.5, more: 3 });
    expect(nextBand("listening", 31)).toEqual({ band: 7.5, more: 1 });
    expect(nextBand("reading", 40)).toBeNull();
  });
});
