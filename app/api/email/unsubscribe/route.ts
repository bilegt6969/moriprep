import { collection, db, getDocs, isSafeIdSegment, query, where } from "@/lib/firebase-server";
import { NextRequest, NextResponse } from "next/server";

const page = (title: string, body: string, status = 200) =>
  new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Mori Prep</title></head><body style="font-family:-apple-system,BlinkMacSystemFont,Helvetica,Arial,sans-serif;color:#1d1d1f;max-width:26rem;margin:18vh auto;padding:0 24px;text-align:center"><h1 style="font-size:28px;letter-spacing:-0.02em">${title}</h1>${body}</body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );

/** Mail scanners open links by themselves, so a visit only shows a button. */
export async function GET() {
  return page(
    "Stop the weekly email?",
    `<p style="color:#6e6e73;line-height:1.5">You can turn it back on any time in Account.</p><form method="post"><button style="margin-top:12px;border:0;border-radius:980px;background:#1d1d1f;color:#fff;font-size:16px;padding:12px 24px;cursor:pointer">Stop the weekly email</button></form>`,
  );
}

/** The button above, and the one-click button mail apps show. */
export async function POST(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!db || !isSafeIdSegment(token)) {
    return page("That link didn't work", "<p>Turn the email off in Account instead.</p>", 400);
  }
  const snap = await getDocs(
    query(collection(db, "emailPreferences"), where("unsubscribeToken", "==", token)),
  );
  await Promise.all(
    snap.docs.map((d) => db!.collection("emailPreferences").doc(d.id).set({ weekly: false }, { merge: true })),
  );
  return page("Done", `<p style="color:#6e6e73">You won't get the weekly email any more.</p>`);
}
