import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
  getUser: vi.fn(),
  create: vi.fn(),
  del: vi.fn(),
}));

vi.mock("@/lib/auth/server", () => ({
  getAdminApp: vi.fn(() => ({})),
  verifyIdToken: mocks.verifyIdToken,
}));
vi.mock("firebase-admin/auth", () => ({
  getAuth: () => ({ getUser: mocks.getUser }),
}));
vi.mock("firebase-admin/firestore", () => ({
  getFirestore: () => ({
    collection: () => ({
      doc: () => ({ create: mocks.create, delete: mocks.del }),
    }),
  }),
}));

import { POST } from "./route";

const fetchMock = vi.fn();
let uidCounter = 0;

function request(token: string | null = "token") {
  return new NextRequest("http://localhost/api/user/signup-notify", {
    method: "POST",
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

function mockUser(ageMs: number, displayName = "Bat") {
  // Fresh uid per test so the in-memory rate limiter never interferes.
  const uid = `user-${++uidCounter}`;
  mocks.verifyIdToken.mockResolvedValue({ uid });
  mocks.getUser.mockResolvedValue({
    uid,
    displayName,
    metadata: { creationTime: new Date(Date.now() - ageMs).toUTCString() },
    providerData: [{ providerId: "google.com" }],
  });
}

describe("POST /api/user/signup-notify", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("DISCORD_SIGNUP_WEBHOOK_URL", "https://discord.test/hook");
    vi.stubGlobal("fetch", fetchMock);
    mocks.create.mockResolvedValue(undefined);
    mocks.del.mockResolvedValue(undefined);
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("does nothing when the webhook is not configured", async () => {
    vi.stubEnv("DISCORD_SIGNUP_WEBHOOK_URL", "");
    const res = await POST(request());
    expect(await res.json()).toEqual({ status: "disabled" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects requests without a valid token", async () => {
    expect((await POST(request(null))).status).toBe(401);
    mocks.verifyIdToken.mockResolvedValue(null);
    expect((await POST(request("bad"))).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("announces a new account once, without pings", async () => {
    mockUser(60_000, "@everyone");
    const res = await POST(request());
    expect(await res.json()).toEqual({ status: "sent" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.allowed_mentions).toEqual({ parse: [] });
    expect(body.embeds[0].fields[1].value).toBe("Google");
  });

  it("skips accounts older than an hour", async () => {
    mockUser(2 * 60 * 60 * 1000);
    expect(await (await POST(request())).json()).toEqual({ status: "not-new" });
    expect(mocks.create).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("skips accounts already announced", async () => {
    mockUser(60_000);
    mocks.create.mockRejectedValue(new Error("ALREADY_EXISTS"));
    expect(await (await POST(request())).json()).toEqual({
      status: "already-sent",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("clears the marker when Discord fails so it can retry", async () => {
    mockUser(60_000);
    fetchMock.mockResolvedValue(new Response("nope", { status: 500 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await POST(request())).status).toBe(502);
    expect(mocks.del).toHaveBeenCalledTimes(1);
  });
});
