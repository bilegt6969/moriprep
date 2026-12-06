import { getTest } from "@/lib/ielts/content";
import { gradeTest, parseResponses } from "@/lib/ielts/grade";
import { NextResponse } from "next/server";

/**
 * POST /api/ielts/tests/:id/check  { responses: { "1": "TRUE", ... } }
 *
 * Marks a reading or listening test on the server, so answer keys are only
 * revealed for a submitted paper and never ship with the page.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const test = getTest(id);
  if (!test)
    return NextResponse.json({ error: "Test not found" }, { status: 404 });
  if (test.module === "writing") {
    return NextResponse.json(
      { error: "Writing tests are not auto-marked" },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON" }, { status: 400 });
  }

  const parsed = parseResponses(body, test);
  if (!parsed.ok)
    return NextResponse.json({ error: parsed.error }, { status: 400 });

  return NextResponse.json(gradeTest(test, parsed.responses));
}
