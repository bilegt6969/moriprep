import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
  getUser: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  del: vi.fn(),
  marker: null as Record<string, unknown> | null,
  profile: {} as Record<string, unknown>,
  txUpdate: vi.fn(),
}));

vi.mock("@/lib/auth/server", () => ({
  getAdminApp: vi.fn(() => ({})),
  verifyIdToken: mocks.verifyIdToken,
}));
vi.mock("firebase-admin/auth", () => ({
  getAuth: () => ({ getUser: mocks.getUser }),
}));
vi.mock("firebase-admin/firestore", () => ({
  FieldValue: { serverTimestamp: () => "now", delete: () => "delete" },
  getFirestore: () => ({
    collection: (name: string) => ({
      doc: () =>
        name === "users"
          ? { get: async () => ({ data: () => mocks.profile }) }
          : { create: mocks.create, update: mocks.update, delete: mocks.del },
    }),
    runTransaction: async (fn: (tx: unknown) => unknown) =>
      fn({
        get: async () => ({ data: () => mocks.marker ?? undefined }),
        update: mocks.txUpdate,
      }),
  }),
}));

import { POST } from "./route";

const fetchMock = vi.fn();
let uidCounter = 0;

function request(stage?: string, token: string | null = "token") {
  return new NextRequest("http://localhost/api/user/signup-notify", {
    method: "POST",
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: stage ? JSON.stringify({ stage }) : undefined,
  });
}

function mockUser(ageMs: number, displayName = "Bat") {
  // Fresh uid per test so the in-memory rate limiter never interferes.
  const uid = `user-${++uidCounter}`;
  mocks.verifyIdToken.mockResolvedValue({ uid });
  mocks.getUser.mockResolvedValue({
    uid,
    displayName,
    email: "bat@example.com",
    emailVerified: true,
    metadata: { creationTime: new Date(Date.now() - ageMs).toUTCString() },
    providerData: [{ providerId: "google.com" }],
  });
}

const sentBody = (i = 0) => JSON.parse(fetchMock.mock.calls[i][1].body);
const field = (body: { embeds: { fields: { name: string; value: string }[] }[] }, name: string) =>
  body.embeds[0].fields.find((f) => f.name === name)?.value;

describe("POST /api/user/signup-notify", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("DISCORD_SIGNUP_WEBHOOK_URL", "https://discord.test/hook");
    vi.stubEnv("DISCORD_SIGNUP_MENTION_ID", "123456789012345678");
    vi.stubGlobal("fetch", fetchMock);
    mocks.create.mockResolvedValue(undefined);
    mocks.update.mockResolvedValue(undefined);
    mocks.del.mockResolvedValue(undefined);
    mocks.marker = null;
    mocks.profile = {};
    fetchMock.mockImplementation(async (url: string) =>
      url.includes("api.telegram.org")
        ? new Response(JSON.stringify({ ok: true, result: { message_id: 42 } }))
        : new Response(JSON.stringify({ id: "999" }), { status: 200 }),
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("does nothing when no channel is configured", async () => {
    vi.stubEnv("DISCORD_SIGNUP_WEBHOOK_URL", "");
    const res = await POST(request());
    expect(await res.json()).toEqual({ status: "disabled" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects requests without a valid token", async () => {
    expect((await POST(request(undefined, null))).status).toBe(401);
    mocks.verifyIdToken.mockResolvedValue(null);
    expect((await POST(request(undefined, "bad"))).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("announces a new account with its details and pings only the owner", async () => {
    mockUser(60_000, "@everyone");
    const res = await POST(request("signup"));
    expect(await res.json()).toEqual({ status: "sent" });
    expect(fetchMock.mock.calls[0][0]).toBe("https://discord.test/hook?wait=true");
    const body = sentBody();
    expect(body.content).toBe("<@123456789012345678> New signup!");
    expect(body.allowed_mentions).toEqual({
      parse: [],
      users: ["123456789012345678"],
    });
    expect(field(body, "Email")).toBe("bat@example.com");
    expect(field(body, "Signed up with")).toBe("Google");
    expect(mocks.update).toHaveBeenCalledWith({ messageId: "999" });
  });

  it("pings nobody when the mention ID is missing or invalid", async () => {
    vi.stubEnv("DISCORD_SIGNUP_MENTION_ID", "bilegt_amartuvshin");
    mockUser(60_000);
    await POST(request());
    expect(sentBody().content).toBe("New signup!");
    expect(sentBody().allowed_mentions).toEqual({ parse: [], users: [] });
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
    fetchMock.mockImplementation(
      async () => new Response("nope", { status: 500 }),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await POST(request())).status).toBe(502);
    expect(mocks.del).toHaveBeenCalledTimes(1);
  });

  it("also sends to Telegram and email when they are configured", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123:abc");
    vi.stubEnv("TELEGRAM_CHAT_ID", "555");
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("SIGNUP_NOTIFY_EMAIL", "me@gmail.com");
    mockUser(60_000, "<b>Bat</b>");
    expect(await (await POST(request())).json()).toEqual({ status: "sent" });

    const urls = fetchMock.mock.calls.map((c) => c[0]);
    expect(urls).toContain("https://api.telegram.org/bot123:abc/sendMessage");
    expect(urls).toContain("https://api.resend.com/emails");

    const tg = JSON.parse(
      fetchMock.mock.calls.find((c) => c[0].includes("telegram"))![1].body,
    );
    expect(tg.chat_id).toBe("555");
    expect(tg.parse_mode).toBe("HTML");
    // A user's name must not be able to inject markup.
    expect(tg.text).toContain("&lt;b&gt;Bat&lt;/b&gt;");

    const mail = JSON.parse(
      fetchMock.mock.calls.find((c) => c[0].includes("resend"))![1].body,
    );
    expect(mail.to).toEqual(["me@gmail.com"]);
    expect(mail.subject).toBe("New user: <b>Bat</b>");
    expect(mail.html).toContain("&lt;b&gt;Bat&lt;/b&gt;");
    expect(mail.text).toContain("bat@example.com");

    expect(mocks.update).toHaveBeenCalledWith({
      messageId: "999",
      telegramMessageId: "42",
    });
  });

  it("keeps the marker when at least one channel succeeds", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123:abc");
    vi.stubEnv("TELEGRAM_CHAT_ID", "555");
    mockUser(60_000);
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockImplementation(async (url: string) =>
      url.includes("discord")
        ? new Response("down", { status: 400 })
        : new Response(JSON.stringify({ ok: true, result: { message_id: 42 } })),
    );
    expect(await (await POST(request())).json()).toEqual({ status: "sent" });
    expect(mocks.del).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenCalledWith({ telegramMessageId: "42" });
  });

  it("retries Telegram when the connection drops", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123:abc");
    vi.stubEnv("TELEGRAM_CHAT_ID", "555");
    mockUser(60_000);
    vi.spyOn(console, "error").mockImplementation(() => {});
    let telegramTries = 0;
    fetchMock.mockImplementation(async (url: string) => {
      if (!url.includes("telegram")) {
        return new Response(JSON.stringify({ id: "999" }));
      }
      telegramTries += 1;
      if (telegramTries === 1) throw new TypeError("fetch failed");
      return new Response(JSON.stringify({ ok: true, result: { message_id: 42 } }));
    });
    expect(await (await POST(request())).json()).toEqual({ status: "sent" });
    expect(telegramTries).toBe(2);
    expect(mocks.update).toHaveBeenCalledWith({
      messageId: "999",
      telegramMessageId: "42",
    });
  });

  it("works with only email configured", async () => {
    vi.stubEnv("DISCORD_SIGNUP_WEBHOOK_URL", "");
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("SIGNUP_NOTIFY_EMAIL", "me@gmail.com");
    mockUser(60_000);
    expect(await (await POST(request())).json()).toEqual({ status: "sent" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.resend.com/emails");
  });

  it("adds onboarding answers by editing the signup message", async () => {
    mockUser(10 * 60_000);
    mocks.marker = { messageId: "999" };
    mocks.profile = {
      role: "student",
      school: "Orchlon",
      grade: "11",
      classLetter: "B",
      goalScore: 1500,
      satTestDates: ["2027-03-13"],
      howDidYouHear: "TikTok",
    };
    expect(await (await POST(request("profile"))).json()).toEqual({
      status: "updated",
    });
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://discord.test/hook/messages/999",
    );
    expect(fetchMock.mock.calls[0][1].method).toBe("PATCH");
    const body = sentBody();
    expect(field(body, "Role")).toBe("Student");
    expect(field(body, "Heard about us from")).toBe("TikTok");
    // The privacy page promises academic details are never shared.
    expect(JSON.stringify(body)).not.toMatch(/Orchlon|11B|1500|2027-03-13/);
    expect(field(body, "Email")).toBe("bat@example.com");
  });

  it("edits the Telegram message and emails the answers after onboarding", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123:abc");
    vi.stubEnv("TELEGRAM_CHAT_ID", "555");
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("SIGNUP_NOTIFY_EMAIL", "me@gmail.com");
    mockUser(10 * 60_000);
    mocks.marker = { messageId: "999", telegramMessageId: "42" };
    mocks.profile = { role: "parent", school: "Orchlon" };
    expect(await (await POST(request("profile"))).json()).toEqual({
      status: "updated",
    });
    const tgCall = fetchMock.mock.calls.find((c) => c[0].includes("telegram"))!;
    expect(tgCall[0]).toBe("https://api.telegram.org/bot123:abc/editMessageText");
    const tg = JSON.parse(tgCall[1].body);
    expect(tg.message_id).toBe(42);
    expect(tg.text).toContain("<b>Role:</b> Parent");
    const mail = JSON.parse(
      fetchMock.mock.calls.find((c) => c[0].includes("resend"))![1].body,
    );
    expect(mail.subject).toContain("finished onboarding");
    expect(mail.text).toContain("Role: Parent");
    expect(mail.text).not.toContain("Orchlon");
  });

  it("does nothing after onboarding for unannounced or already-updated accounts", async () => {
    mockUser(10 * 60_000);
    mocks.marker = null;
    expect(await (await POST(request("profile"))).json()).toEqual({
      status: "nothing-to-update",
    });
    mocks.marker = { messageId: "999", profileAddedAt: "earlier" };
    expect(await (await POST(request("profile"))).json()).toEqual({
      status: "nothing-to-update",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
