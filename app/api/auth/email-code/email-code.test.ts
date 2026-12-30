import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
  doc: null as Record<string, unknown> | null,
  counter: null as Record<string, unknown> | null,
  getUserByEmail: vi.fn(),
  createUser: vi.fn(),
}));

vi.mock("@/lib/auth/server", () => ({ getAdminApp: vi.fn(() => ({})) }));
vi.mock("firebase-admin/auth", () => ({
  getAuth: () => ({
    getUserByEmail: store.getUserByEmail,
    createUser: store.createUser,
  }),
}));

const ts = (ms: number) => ({ toMillis: () => ms });

vi.mock("firebase-admin/firestore", () => {
  const ref = {
    get: async () => ({ data: () => store.doc ?? undefined }),
    set: async (data: Record<string, unknown>) => {
      // Firestore hands Dates back as Timestamps.
      store.doc = {
        ...data,
        sentAt: ts((data.sentAt as Date).getTime()),
        expiresAt: ts((data.expiresAt as Date).getTime()),
      };
    },
    delete: async () => {
      store.doc = null;
    },
  };
  return {
    getFirestore: () => ({
      collection: (name: string) => ({
        doc: () => (name === "emailCodeSends" ? { counter: true } : ref),
      }),
      runTransaction: async (fn: (tx: unknown) => unknown) =>
        fn({
          get: async (r: { counter?: boolean }) => ({
            data: () => (r.counter ? store.counter : store.doc) ?? undefined,
          }),
          set: (r: { counter?: boolean }, data: Record<string, unknown>) => {
            if (r.counter) {
              store.counter = {
                ...data,
                windowStart: ts((data.windowStart as Date).getTime()),
              };
            }
          },
          update: (
            r: { counter?: boolean },
            patch: Record<string, unknown>,
          ) => {
            if (r.counter) store.counter = { ...store.counter, ...patch };
            else store.doc = { ...store.doc, ...patch };
          },
          delete: () => {
            store.doc = null;
          },
        }),
    }),
  };
});

import { POST as send } from "./send/route";
import { POST as verify } from "./verify/route";

const fetchMock = vi.fn();
let ipCounter = 0;
let ip = "";

function req(body: unknown) {
  return new NextRequest("http://localhost/api", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

/** The code that was put in the last email. */
function sentCode() {
  const body = JSON.parse(fetchMock.mock.calls.at(-1)![1].body);
  return (body.text as string)
    .match(/(\d{3}) (\d{3})/)!
    .slice(1)
    .join("");
}

describe("email code signup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ip = `10.0.0.${++ipCounter}`;
    store.doc = null;
    store.counter = null;
    store.getUserByEmail.mockRejectedValue(new Error("not found"));
    store.createUser.mockResolvedValue({ uid: "new" });
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: "x" })));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("emails a code and creates a verified account when it matches", async () => {
    const res = await send(req({ email: " New@Gmail.com " }));
    expect(await res.json()).toEqual({ status: "sent" });
    const mail = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(mail.to).toEqual(["new@gmail.com"]);
    expect(store.doc?.codeHash).toBeTruthy();
    expect(JSON.stringify(store.doc)).not.toContain(sentCode());

    const ok = await verify(
      req({ email: "new@gmail.com", code: sentCode(), password: "secret1" }),
    );
    expect(await ok.json()).toEqual({ status: "created" });
    expect(store.createUser).toHaveBeenCalledWith({
      email: "new@gmail.com",
      password: "secret1",
      emailVerified: true,
    });
    expect(store.doc).toBeNull();
  });

  it("refuses an email that already has an account", async () => {
    store.getUserByEmail.mockResolvedValue({ uid: "old" });
    const res = await send(req({ email: "old@gmail.com" }));
    expect(res.status).toBe(409);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("points Google-only accounts to the Google button", async () => {
    store.getUserByEmail.mockResolvedValue({
      uid: "g",
      providerData: [{ providerId: "google.com" }],
    });
    const res = await send(req({ email: "g@gmail.com" }));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toContain("Google");
  });

  it("lets a class of 40 on one school connection ask for codes", async () => {
    for (let i = 0; i < 40; i++) {
      store.doc = null;
      store.counter = null;
      fetchMock.mockResolvedValue(new Response("{}"));
      expect((await send(req({ email: `s${i}@school.mn` }))).status).toBe(200);
    }
  });

  it("reports unavailable when the email can't be sent, so signup can fall back", async () => {
    fetchMock.mockResolvedValue(
      new Response("domain not verified", { status: 403 }),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await send(req({ email: "a@b.co" }));
    expect(await res.json()).toEqual({ status: "unavailable" });
    expect(store.doc).toBeNull();
  });

  it("makes people wait before sending another code", async () => {
    await send(req({ email: "a@b.co" }));
    const again = await send(req({ email: "a@b.co" }));
    expect(again.status).toBe(429);
    expect((await again.json()).retryAfter).toBeGreaterThan(0);
  });

  it("caps codes per address at five an hour", async () => {
    for (let i = 0; i < 5; i++) {
      store.doc = null; // skip the 30-second cooldown between sends
      expect((await send(req({ email: "victim@b.co" }))).status).toBe(200);
    }
    store.doc = null;
    const sixth = await send(req({ email: "victim@b.co" }));
    expect(sixth.status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("rejects a wrong code without creating the account", async () => {
    await send(req({ email: "a@b.co" }));
    const wrong = sentCode() === "000000" ? "111111" : "000000";
    const res = await verify(
      req({ email: "a@b.co", code: wrong, password: "secret1" }),
    );
    expect(res.status).toBe(400);
    expect(store.doc?.attempts).toBe(1);
    expect(store.createUser).not.toHaveBeenCalled();
  });

  it("locks the code after five wrong tries", async () => {
    await send(req({ email: "a@b.co" }));
    const right = sentCode();
    const wrong = right === "000000" ? "111111" : "000000";
    for (let i = 0; i < 4; i++) {
      await verify(req({ email: "a@b.co", code: wrong, password: "secret1" }));
    }
    const fifth = await verify(
      req({ email: "a@b.co", code: wrong, password: "secret1" }),
    );
    expect(fifth.status).toBe(410);
    const after = await verify(
      req({ email: "a@b.co", code: right, password: "secret1" }),
    );
    expect(after.status).toBe(410);
    expect(store.createUser).not.toHaveBeenCalled();
  });

  it("rejects an expired code", async () => {
    await send(req({ email: "a@b.co" }));
    store.doc = { ...store.doc, expiresAt: ts(Date.now() - 1) };
    const res = await verify(
      req({ email: "a@b.co", code: sentCode(), password: "secret1" }),
    );
    expect(res.status).toBe(410);
    expect((await res.json()).expired).toBe(true);
  });

  it("checks the input", async () => {
    expect((await send(req({ email: "nope" }))).status).toBe(400);
    expect(
      (await verify(req({ email: "a@b.co", code: "12", password: "secret1" })))
        .status,
    ).toBe(400);
    expect(
      (await verify(req({ email: "a@b.co", code: "123456", password: "123" })))
        .status,
    ).toBe(400);
  });
});
