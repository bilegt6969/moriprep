import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("@/lib/firebase-server", () => ({
  db: {},
  isSafeIdSegment: (v: unknown) => typeof v === "string" && /^[\w-]+$/.test(v),
  doc: (_: unknown, name: string, id: string) => `${name}/${id}`,
  collection: (_: unknown, name: string) => name,
  where: () => null,
  query: (name: string) => name,
  getDoc: async (path: string) => {
    const docs: Record<string, unknown> = {
      "parentLinks/good": { userId: "u1" },
      "users/u1": { name: "Bat Erdene", email: "private@example.com", school: "Private School", bestTotalScore: 1230 },
    };
    return { exists: () => path in docs, data: () => docs[path] };
  },
  getDocs: async () => ({
    docs: [0, 0, 0, 1, 1, 3, 9].map((d, i) => ({
      data: () => ({
        userId: "u1",
        domain: "Algebra",
        isCorrect: i % 2 === 0,
        timestamp: new Date(Date.now() - d * 86_400_000).toISOString(),
      }),
    })),
  }),
}));

import ParentPage from "./page";

const render = async (token: string) =>
  renderToStaticMarkup(await ParentPage({ params: Promise.resolve({ token }) }));

describe("parent page", () => {
  it("shows the week, but never email, school, full name or scores", async () => {
    const html = await render("good");
    expect(html).toContain("Bat’s week");
    expect(html).toMatch(/>6<\/span>.*questions/s);
    expect(html).not.toMatch(/Erdene|example\.com|Private School|1230|u1/);
  });
  it("is not found for a wrong or turned-off link", async () => {
    await expect(render("gone")).rejects.toThrow("NOT_FOUND");
    await expect(render("../users/u1")).rejects.toThrow("NOT_FOUND");
  });
});
