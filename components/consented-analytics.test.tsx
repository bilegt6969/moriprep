// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConsentedAnalytics } from "./consented-analytics";
import { CONSENT_COOKIE, CookieConsentProvider } from "./cookie-consent";

vi.mock("@vercel/analytics/next", () => ({ Analytics: () => <i>analytics</i> }));

const show = () =>
  render(
    <CookieConsentProvider>
      <ConsentedAnalytics />
    </CookieConsentProvider>,
  );
const loaded = () => screen.queryByText("analytics") !== null;
const bar = () => screen.queryByRole("region", { name: "Cookies" });

beforeEach(() => {
  document.cookie = `${CONSENT_COOKIE}=; max-age=0; path=/`;
});
afterEach(cleanup);

describe("ConsentedAnalytics", () => {
  it("stays off until someone chooses", () => {
    show();
    expect(bar()).not.toBeNull();
    expect(loaded()).toBe(false);
  });

  it("loads after Accept, and on later visits", async () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    await waitFor(() => expect(loaded()).toBe(true));
    cleanup();
    show();
    expect(loaded()).toBe(true);
    expect(bar()).toBeNull();
  });

  it("stays off after Reject, and on later visits", async () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    await waitFor(() => expect(bar()).toBeNull());
    expect(loaded()).toBe(false);
    cleanup();
    show();
    expect(loaded()).toBe(false);
    expect(bar()).toBeNull();
  });
});
