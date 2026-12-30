import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

type Doc = Record<string, unknown>;
const store = vi.hoisted(() => ({ data: new Map<string, Record<string, unknown>>() }));

vi.mock("@/lib/auth/server", () => ({
  verifyIdToken: async (t: string) => (t.startsWith("user-") ? { uid: t } : null),
  getAdminApp: () => ({}),
}));
vi.mock("firebase-admin/auth", () => ({
  getAuth: () => ({ getUser: async (uid: string) => ({ email: `${uid}@example.com`, disabled: false }) }),
}));
vi.mock("@/lib/firebase-server", () => {
  const { data } = store;
  const ref = (name: string, id: string) => ({
    path: `${name}/${id}`,
    delete: async () => void data.delete(`${name}/${id}`),
    set: async (v: Doc) => void data.set(`${name}/${id}`, { ...data.get(`${name}/${id}`), ...v }),
  });
  const db = { collection: (name: string) => ({ doc: (id: string) => ref(name, id) }) };
  return {
    db,
    isSafeIdSegment: (v: unknown) => typeof v === "string" && /^[A-Za-z0-9_.:\-]+$/.test(v),
    collection: (_: unknown, name: string) => name,
    doc: (_: unknown, name: string, id: string) => ref(name, id),
    where: (field: string, __: string, value: unknown) => ({ field, value }),
    query: (name: string, w: { field: string; value: unknown }) => ({ name, w }),
    getDocs: async ({ name, w }: { name: string; w: { field: string; value: unknown } }) => ({
      docs: [...data]
        .filter(([k, v]) => k.startsWith(`${name}/`) && v[w.field] === w.value)
        .map(([k, v]) => ({ id: k.split("/")[1], data: () => v })),
    }),
    getDoc: async ({ path }: { path: string }) => ({ exists: () => data.has(path), data: () => data.get(path) }),
    setDoc: async (r: { set: (v: Doc) => Promise<void> }, v: Doc) => r.set(v),
    createDoc: async ({ path }: { path: string }, v: Doc) => {
      if (data.has(path)) return false;
      data.set(path, v);
      return true;
    },
  };
});

import { GET as cron } from "@/app/api/cron/weekly-email/route";
import { GET as askStop, POST as stop } from "@/app/api/email/unsubscribe/route";
import { POST as grade } from "@/app/api/mock/grade/route";
import { GET as results } from "@/app/api/mock/results/route";
import { GET as prefs, POST as setPrefs } from "@/app/api/user/email-preferences/route";
import { DELETE as unlink, GET as getLink, POST as makeLink } from "@/app/api/user/parent-link/route";

const req = (path: string, opts: { method?: string; as?: string; body?: unknown } = {}) =>
  new NextRequest(`http://localhost${path}`, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers: opts.as ? { authorization: `Bearer ${opts.as}` } : {},
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });

beforeEach(() => {
  store.data.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("mock tests", () => {
  const attempt = { testId: "try-1", attemptId: "a1", answers: { 1: "B" }, score: 5 };

  it("marks a guest without saving", async () => {
    const data = await (await grade(req("/", { body: attempt }))).json();
    expect(data).toMatchObject({ saved: false, result: { score: 1, total: 5 } });
    expect(store.data.size).toBe(0);
  });
  it("saves once per attempt, with the server's score", async () => {
    await grade(req("/", { body: attempt, as: "user-1" }));
    const again = await (await grade(req("/", { body: attempt, as: "user-1" }))).json();
    expect(again.saved).toBe(true);
    expect([...store.data.values()]).toEqual([expect.objectContaining({ userId: "user-1", score: 1 })]);
  });
  it("lists only your own scores", async () => {
    await grade(req("/", { body: attempt, as: "user-1" }));
    expect(await (await results(req("/", { as: "user-1" }))).json()).toHaveLength(1);
    expect(await (await results(req("/", { as: "user-2" }))).json()).toEqual([]);
    expect((await results(req("/"))).status).toBe(401);
  });
  it("refuses unknown tests and broken requests", async () => {
    expect((await grade(req("/", { body: { testId: "nope" } }))).status).toBe(400);
    expect((await grade(new NextRequest("http://localhost/", { method: "POST", body: "{" }))).status).toBe(400);
  });
});

describe("parent link", () => {
  it("is off by default, stable once made, and gone when turned off", async () => {
    const as = "user-1";
    expect(await (await getLink(req("/", { as }))).json()).toEqual({ token: null });
    const { token } = await (await makeLink(req("/", { as, method: "POST" }))).json();
    expect(token.length).toBeGreaterThanOrEqual(32);
    expect(await (await makeLink(req("/", { as, method: "POST" }))).json()).toEqual({ token });
    // Another student can neither see it nor turn it off.
    expect(await (await getLink(req("/", { as: "user-2" }))).json()).toEqual({ token: null });
    await unlink(req("/", { as: "user-2", method: "DELETE" }));
    expect(store.data.has(`parentLinks/${token}`)).toBe(true);
    await unlink(req("/", { as, method: "DELETE" }));
    expect(store.data.size).toBe(0);
  });
  it("needs an account", async () => {
    expect((await makeLink(req("/", { method: "POST" }))).status).toBe(401);
  });
});

describe("weekly email", () => {
  const optIn = (as: string) => setPrefs(req("/", { as, body: { weekly: true } }));

  it("is off by default, and only a click stops it", async () => {
    expect(await (await prefs(req("/", { as: "user-1" }))).json()).toEqual({ weekly: false });
    await optIn("user-1");
    const token = store.data.get("emailPreferences/user-1")!.unsubscribeToken;
    await askStop();
    expect(store.data.get("emailPreferences/user-1")!.weekly).toBe(true);
    await stop(req(`/?token=${token}`, { method: "POST" }));
    expect(store.data.get("emailPreferences/user-1")!.weekly).toBe(false);
  });

  it("can't be started without the secret", async () => {
    expect((await cron(req("/"))).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "s3cret");
    expect((await cron(req("/", { as: "wrong!" }))).status).toBe(401);
    expect((await cron(req("/", { as: "undefined" }))).status).toBe(401);
  });

  it("goes only to people who asked, once a day", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    vi.stubEnv("RESEND_API_KEY", "k");
    vi.stubEnv("WEEKLY_EMAIL_FROM", "Mori Prep <a@example.com>");
    const send = vi.fn(async (_url: string, _init: { body: string }) => new Response("{}"));
    vi.stubGlobal("fetch", send);
    await optIn("user-1");
    await setPrefs(req("/", { as: "user-2", body: { weekly: false } }));

    expect(await (await cron(req("/", { as: "s3cret" }))).json()).toEqual({ sent: 1, failed: 0, left: 0 });
    const messages = JSON.parse(send.mock.calls[0][1].body);
    expect(messages.map((m: { to: string[] }) => m.to)).toEqual([["user-1@example.com"]]);
    expect(await (await cron(req("/", { as: "s3cret" }))).json()).toMatchObject({ sent: 0 });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("tries again later when sending fails", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    vi.stubEnv("RESEND_API_KEY", "k");
    vi.stubEnv("WEEKLY_EMAIL_FROM", "a@example.com");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 500 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await optIn("user-1");
    expect(await (await cron(req("/", { as: "s3cret" }))).json()).toMatchObject({ sent: 0, failed: 1 });
    expect(store.data.get("emailPreferences/user-1")!.lastSent).toBeUndefined();
  });
});
