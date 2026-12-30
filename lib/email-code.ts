import { renderCodeEmail } from "@/lib/email-templates";
import { createHash, randomInt, timingSafeEqual } from "crypto";

/**
 * Server-only helpers for the 6-digit code that confirms an email address
 * before an email/password account is created.
 *
 * Codes live in `emailCodes/{sha256(email)}` (server-only under the Firestore
 * rules) as a salted hash, never in plain text, and expire after 10 minutes
 * or 5 wrong tries.
 */

export const CODE_LENGTH = 6;
export const CODE_TTL_MS = 10 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 30 * 1000;
export const MAX_ATTEMPTS = 5;

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/** True when the account can only sign in with Google (it has no password). */
export function usesGoogleOnly(user: {
  providerData?: { providerId: string }[];
}): boolean {
  const ids = (user.providerData ?? []).map((p) => p.providerId);
  return ids.includes("google.com") && !ids.includes("password");
}

export function emailKey(email: string) {
  return createHash("sha256").update(email).digest("hex");
}

export function newCode() {
  return String(randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, "0");
}

export function hashCode(email: string, code: string, salt: string) {
  return createHash("sha256").update(`${salt}:${email}:${code}`).digest("hex");
}

export function codeMatches(stored: string, candidate: string) {
  const a = Buffer.from(stored, "hex");
  const b = Buffer.from(candidate, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Sends the code email through Resend. Resolves true when it was accepted. */
export async function sendCodeEmail(email: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const from =
    process.env.SIGNUP_CODE_EMAIL_FROM ||
    process.env.SIGNUP_NOTIFY_EMAIL_FROM ||
    "Mori Prep <onboarding@resend.dev>";

  const { subject, html, text } = renderCodeEmail(code);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject,
        html,
        text,
      }),
    });
    if (res.ok) return true;
    console.error(
      "Verification email failed:",
      res.status,
      (await res.text()).slice(0, 500),
    );
  } catch (error) {
    console.error("Verification email failed:", error);
  }
  return false;
}
