// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SKIP_INTRO_SCRIPT, rememberSignedIn } from "@/lib/public-intro";
import { PublicIntroGate } from "./public-intro-gate";

const fake = vi.hoisted(() => ({
  auth: { currentUser: null as object | null },
  notify: (_user: object | null) => {},
  replace: vi.fn(),
}));

vi.mock("@/lib/firebase", () => ({ auth: fake.auth }));
vi.mock("firebase/auth", () => ({
  onAuthStateChanged: (_auth: unknown, callback: (user: object | null) => void) => {
    fake.notify = callback;
    return () => {};
  },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: fake.replace }),
}));

const show = () =>
  render(
    <PublicIntroGate intro={<p>intro</p>} appParams={["test", "attempt"]}>
      <p>app</p>
    </PublicIntroGate>,
  );

beforeEach(() => {
  fake.auth.currentUser = null;
  fake.replace.mockReset();
  localStorage.clear();
  delete document.documentElement.dataset.skipIntro;
  window.history.replaceState(null, "", "/practice-test");
});
afterEach(cleanup);

describe("PublicIntroGate", () => {
  it("keeps the intro for signed-out visitors, without a redirect", () => {
    show();
    act(() => fake.notify(null));
    expect(screen.queryByText("intro")).not.toBeNull();
    expect(screen.queryByText("app")).toBeNull();
    expect(fake.replace).not.toHaveBeenCalled();
  });

  it("swaps to the app once someone is signed in", () => {
    show();
    act(() => fake.notify({ uid: "1" }));
    expect(screen.queryByText("app")).not.toBeNull();
    expect(screen.queryByText("intro")).toBeNull();
  });

  it("goes straight to the app when the sign-in is already known", () => {
    fake.auth.currentUser = { uid: "1" };
    show();
    expect(screen.queryByText("app")).not.toBeNull();
  });

  it("sends signed-out links into a test to sign-in, and back after", () => {
    window.history.replaceState(null, "", "/practice-test?test=october-sat");
    show();
    act(() => fake.notify(null));
    expect(fake.replace).toHaveBeenCalledWith(
      "/sign-in?next=%2Fpractice-test%3Ftest%3Doctober-sat",
    );
  });
});

describe("SKIP_INTRO_SCRIPT", () => {
  const run = () => {
    delete document.documentElement.dataset.skipIntro;
    new Function(SKIP_INTRO_SCRIPT)();
    return "skipIntro" in document.documentElement.dataset;
  };

  it("hides the intro only from signed-in students and links into the app", () => {
    expect(run()).toBe(false);
    rememberSignedIn(true);
    expect(run()).toBe(true);
    rememberSignedIn(false);
    expect(run()).toBe(false);
    window.history.replaceState(null, "", "/question-rush?configure=rw");
    expect(run()).toBe(true);
  });
});
