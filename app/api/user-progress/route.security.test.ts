import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// In-memory Firestore stand-in for the server shim.
const store = vi.hoisted(() => new Map<string, Record<string, any>>());
const fake = vi.hoisted(() => {
  const ref = (path: string) => ({ path });
  return {
    db: {},
    isSafeIdSegment: (v: unknown) => typeof v === "string" && /^[\w.:-]+$/.test(v),
    doc: (_db: unknown, name: string, id: string) => ref(`${name}/${id}`),
    collection: vi.fn(),
    query: vi.fn(),
    where: vi.fn(),
    getDocs: vi.fn(),
    getDoc: async (r: { path: string }) => ({
      exists: () => store.has(r.path),
      data: () => store.get(r.path),
    }),
    createDoc: async (r: { path: string }, data: Record<string, any>) => {
      if (store.has(r.path)) return false;
      store.set(r.path, structuredClone(data));
      return true;
    },
    updateDoc: async (r: { path: string }, data: Record<string, any>) => {
      const cur = store.get(r.path)!;
      for (const [k, v] of Object.entries(data)) {
        if (v && typeof v === "object" && "__inc" in v) cur[k] = (cur[k] ?? 0) + v.__inc;
        else if (v && typeof v === "object" && "__union" in v) cur[k] = [...(cur[k] ?? []), ...v.__union];
        else cur[k] = v;
      }
    },
    increment: (n: number) => ({ __inc: n }),
    arrayUnion: (...items: unknown[]) => ({ __union: items }),
  };
});

vi.mock("@/lib/firebase-server", () => fake);
vi.mock("@/lib/auth/server", () => ({
  verifyIdToken: vi.fn(async () => ({ uid: "alice" })),
}));
vi.mock("@/lib/question-bank", () => ({
  getBankQuestion: (id: string) =>
    id === "q1"
      ? { id: "q1", section: "Reading and Writing", domain: "Craft and Structure", skill: "Words in Context", difficulty: "Easy", isSpr: false, correctAnswer: "B", acceptedAnswers: null }
      : undefined,
  gradeAnswer: (q: { correctAnswer: string }, a: string) => a.trim().toUpperCase() === q.correctAnswer,
}));

import { resetRateLimits } from "@/lib/rate-limit";
import { POST } from "./route";

const post = (body: Record<string, unknown>) =>
  POST(
    new NextRequest("http://localhost/api/user-progress", {
      method: "POST",
      headers: { authorization: "Bearer t", "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

describe("POST /api/user-progress grading", () => {
  beforeEach(() => {
    store.clear();
    resetRateLimits();
  });

  it("ignores a faked isCorrect and grades on the server", async () => {
    const res = await post({ questionId: "q1", answer: "C", isCorrect: true, timeSpent: 1000 });
    const json = await res.json();
    expect(json.isCorrect).toBe(false);
    expect(store.get("userProgress/alice_q1")!.attempts[0].isCorrect).toBe(false);
    expect(store.get("userStats/alice")!.correctAnswers).toBe(0);
  });

  it("counts each question once on the leaderboard", async () => {
    await post({ questionId: "q1", answer: "B", timeSpent: 1000 });
    await post({ questionId: "q1", answer: "B", timeSpent: 1000 });
    await post({ questionId: "q1", answer: "B", timeSpent: 1000 });
    const stats = store.get("userStats/alice")!;
    expect(stats.totalQuestions).toBe(1);
    expect(stats.correctAnswers).toBe(1);
    expect(store.get("userProgress/alice_q1")!.attempts).toHaveLength(3);
  });

  it("does not award points for unknown questions", async () => {
    const res = await post({ questionId: "zzz", answer: "A", isCorrect: true });
    expect(res.status).toBe(200);
    expect(store.has("userStats/alice")).toBe(false);
  });

  it("rejects ids that would escape the document path", async () => {
    const res = await post({ questionId: "../x/y", answer: "A", isCorrect: true });
    expect(res.status).toBe(400);
  });

  it("rate-limits bursts", async () => {
    let last: Response | undefined;
    for (let i = 0; i < 31; i += 1) last = await post({ questionId: "q1", answer: "B" });
    expect(last!.status).toBe(429);
  });
});
