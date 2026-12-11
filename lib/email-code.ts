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

  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  const html = `<!doctype html>
<html><body style="margin:0;background:#f5f5f7;padding:40px 16px;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue',Helvetica,Arial,sans-serif;color:#1d1d1f">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#ffffff;border-radius:20px;padding:40px 36px">
      <tr><td style="font-size:13px;font-weight:600;letter-spacing:0.02em;color:#86868b;text-transform:uppercase">Mori Prep</td></tr>
      <tr><td style="padding-top:20px;font-size:24px;line-height:1.2;font-weight:600;letter-spacing:-0.02em">Your verification code</td></tr>
      <tr><td style="padding-top:10px;font-size:15px;line-height:1.5;color:#424245">Enter this code to finish creating your account.</td></tr>
      <tr><td style="padding:28px 0">
        <div style="background:#f5f5f7;border-radius:14px;padding:22px 0;text-align:center;font-size:36px;font-weight:600;letter-spacing:0.18em;font-variant-numeric:tabular-nums;color:#1d1d1f">${spaced}</div>
      </td></tr>
      <tr><td style="font-size:13px;line-height:1.5;color:#86868b">The code expires in 10 minutes. If you didn't try to sign up for Mori Prep, you can ignore this email.</td></tr>
    </table>
  </td></tr></table>
</body></html>`;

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
        subject: `${spaced} is your Mori Prep code`,
        html,
        text: `Your Mori Prep verification code is ${spaced}.\n\nIt expires in 10 minutes. If you didn't try to sign up, ignore this email.`,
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
