import { afterEach, describe, expect, it, vi } from "vitest";
import { inAppBrowserName } from "./in-app-browser";
import { nextPath, signInPath, withNext } from "./messages";

const ORIGIN = "https://www.moriprep.xyz";
function at(path: string) {
  const url = new URL(path, ORIGIN);
  vi.stubGlobal("window", {
    location: { pathname: url.pathname, search: url.search, origin: ORIGIN },
  });
}
afterEach(() => vi.unstubAllGlobals());

describe("nextPath", () => {
  const next = (value: string) => {
    at(`/sign-in?next=${encodeURIComponent(value)}`);
    return nextPath();
  };

  it("returns to a page on this site", () => {
    expect(next("/plan")).toBe("/plan");
    expect(next("/question-rush/math?domain=a&n=2")).toBe(
      "/question-rush/math?domain=a&n=2",
    );
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\\evil.example",
    "plan",
  ])("refuses %j", (value) => {
    expect(next(value)).toBe("/overview");
  });

  it("never loops back to the sign-in pages", () => {
    expect(next("/sign-in")).toBe("/overview");
    expect(next("/signup?next=/plan")).toBe("/overview");
  });
});

describe("keeping the page through sign-in", () => {
  it("remembers the page and its query", () => {
    at("/practice-test?test=october");
    expect(signInPath()).toBe("/sign-in?next=%2Fpractice-test%3Ftest%3Doctober");
  });

  it("carries it between sign-in and sign-up", () => {
    at("/sign-in?next=/plan");
    expect(withNext("/signup")).toBe("/signup?next=%2Fplan");
    at("/sign-in");
    expect(withNext("/signup")).toBe("/signup");
  });
});

describe("inAppBrowserName", () => {
  it("spots app browsers and leaves real ones alone", () => {
    const ios = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
    expect(inAppBrowserName(`${ios} Mobile/22A Instagram 350.0`)).toBe("Instagram");
    expect(inAppBrowserName(`${ios} Mobile/22A [FBAN/FBIOS;FBAV/480]`)).toBe("Facebook");
    expect(inAppBrowserName(`${ios} Version/18.0 Mobile/22A Safari/604.1`)).toBeNull();
    expect(inAppBrowserName("Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36")).toBeNull();
  });
});
