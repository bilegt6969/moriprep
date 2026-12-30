import { handleAuthError, verifyAuthToken } from "@/lib/auth-verification";
import {
  collection,
  createDoc,
  db,
  doc,
  getDocs,
  query,
  where,
} from "@/lib/firebase-server";
import { rateLimit } from "@/lib/rate-limit";
import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";

/**
 * The student's private progress link for a parent. Off until the student
 * makes one; deleting it stops the old address working at once. The token is
 * the document id, so the page needs no search and nothing can be guessed.
 */
async function linksOf(uid: string) {
  const snap = await getDocs(query(collection(db!, "parentLinks"), where("userId", "==", uid)));
  return snap.docs;
}

async function handle(
  request: NextRequest,
  run: (uid: string) => Promise<{ token: string | null }>,
) {
  try {
    const uid = await verifyAuthToken(request);
    if (!db) return NextResponse.json({ error: "Firebase not initialized" }, { status: 500 });
    if (!rateLimit(`parent-link:${uid}`, 30, 10 * 60_000).ok) {
      return NextResponse.json({ error: "Please wait a few minutes." }, { status: 429 });
    }
    return NextResponse.json(await run(uid));
  } catch (error) {
    return handleAuthError(error);
  }
}

export const GET = (request: NextRequest) =>
  handle(request, async (uid) => ({ token: (await linksOf(uid))[0]?.id ?? null }));

export const POST = (request: NextRequest) =>
  handle(request, async (uid) => {
    const existing = (await linksOf(uid))[0]?.id;
    if (existing) return { token: existing };
    const token = randomBytes(24).toString("base64url");
    await createDoc(doc(db!, "parentLinks", token), {
      userId: uid,
      createdAt: new Date().toISOString(),
    });
    return { token };
  });

export const DELETE = (request: NextRequest) =>
  handle(request, async (uid) => {
    await Promise.all((await linksOf(uid)).map((d) => db!.collection("parentLinks").doc(d.id).delete()));
    return { token: null };
  });
