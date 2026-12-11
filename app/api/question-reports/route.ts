import { handleAuthError, verifyAuthToken } from "@/lib/auth-verification";
import {
  collection,
  db,
  doc,
  setDoc,
} from "@/lib/firebase-server";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    // Verify Firebase Admin is configured
    if (!db) {
      return NextResponse.json(
        { error: "Firebase not initialized" },
        { status: 500 },
      );
    }

    // Authenticate the request
    const authenticatedUserId = await verifyAuthToken(request);

    const limited = rateLimit(`report:${authenticatedUserId}`, 10, 60 * 60_000);
    if (!limited.ok) {
      return NextResponse.json(
        { error: "You've sent a lot of reports. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
      );
    }

    // Parse request body
    const body = await request.json();
    const { questionId, reportType, details } = body;

    // Details are optional: "Wrong answer" often needs no explanation.
    if (!questionId || !reportType) {
      return NextResponse.json(
        { error: "Choose what's wrong with the question." },
        { status: 400 },
      );
    }

    // Sanitize inputs
    const sanitizedQuestionId = String(questionId).trim().slice(0, 200);
    const sanitizedReportType = String(reportType).trim().slice(0, 60);
    const sanitizedDetails =
      typeof details === "string" ? details.trim().slice(0, 2000) : "";

    // Create report with server-controlled userId
    const reportRef = doc(collection(db, "questionReports"));
    const report = {
      userId: authenticatedUserId, // Server-enforced ownership
      questionId: sanitizedQuestionId,
      reportType: sanitizedReportType,
      details: sanitizedDetails,
      createdAt: new Date(),
    };

    await setDoc(reportRef, report);

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return handleAuthError(error);
    }
    console.error("Error saving question report:", error);
    return NextResponse.json(
      { error: "Failed to save report" },
      { status: 500 },
    );
  }
}
