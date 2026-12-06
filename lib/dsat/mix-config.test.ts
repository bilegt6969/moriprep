import { describe, expect, it } from "vitest";
import {
  defaultMix,
  mixHref,
  normalizeMix,
  parseMixParams,
} from "./mix-config";

describe("mix config", () => {
  it("round-trips through the URL", () => {
    const c = {
      length: 40 as const,
      difficulties: ["Hard"],
      rwDomains: ["Expression of Ideas"],
      mathDomains: ["Algebra"],
    };
    const url = new URL(mixHref(c, "abc-1"), "http://x");
    expect(parseMixParams(url.searchParams)).toEqual({
      config: c,
      id: "abc-1",
    });
  });

  it("drops unknown values and falls back to everything", () => {
    const c = normalizeMix({
      length: 7,
      difficulties: ["Impossible"],
      rwDomains: [],
      mathDomains: "Algebra",
    });
    expect(c).toEqual(defaultMix());
  });

  it("sanitizes the session id", () => {
    const sp = new URLSearchParams("id=<script>&n=10");
    expect(parseMixParams(sp).id).toBe("script");
    expect(parseMixParams(new URLSearchParams("")).id).toBe("default");
  });
});
