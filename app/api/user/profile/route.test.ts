import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const writes = vi.hoisted(() => [] as Record<string, unknown>[]);

vi.mock("@/lib/firebase-server", () => ({
  db: {},
  doc: (_db: unknown, name: string, id: string) => ({ path: `${name}/${id}` }),
  getDoc: vi.fn(),
  setDoc: vi.fn(async (_ref: unknown, data: Record<string, unknown>) => {
    writes.push(data);
  }),
}));
vi.mock("@/lib/auth/server", () => ({
  verifyIdToken: vi.fn(async () => ({ uid: "alice" })),
}));

import { PATCH } from "./route";

const patch = (body: Record<string, unknown>) =>
  PATCH(
    new NextRequest("http://localhost/api/user/profile", {
      method: "PATCH",
      headers: { authorization: "Bearer t", "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

describe("PATCH /api/user/profile score fields", () => {
  beforeEach(() => {
    writes.length = 0;
  });

  it.each([1350, 400, 1600, "1450"])("accepts the SAT total %s", async (score) => {
    const res = await patch({ bestTotalScore: score });
    expect(res.status).toBe(200);
    expect(writes).toEqual([{ bestTotalScore: Number(score) }]);
  });

  it("clears a score with null", async () => {
    const res = await patch({ goalScore: null });
    expect(res.status).toBe(200);
    expect(writes).toEqual([{ goalScore: null }]);
  });

  it.each([399, 1610, 1455, 0, -10, 1350.5, "1500abc", "", "abc", true])(
    "rejects %s and writes nothing",
    async (score) => {
      const res = await patch({ goalScore: score });
      expect(res.status).toBe(400);
      expect(writes).toEqual([]);
    },
  );

  it("still trims names and caps them at 120 characters", async () => {
    const res = await patch({ name: `  ${"y".repeat(200)}  ` });
    expect(res.status).toBe(200);
    expect(writes).toEqual([{ name: "y".repeat(120) }]);
  });
});
