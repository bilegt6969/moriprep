import { renderSignupAlertEmail } from "@/lib/email-templates";

/**
 * Server-only senders for new-signup announcements (Discord, Telegram,
 * email). Each channel turns on when its environment variables are set:
 *
 * - Discord:  DISCORD_SIGNUP_WEBHOOK_URL, optional DISCORD_SIGNUP_MENTION_ID
 * - Telegram: TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
 * - Email:    RESEND_API_KEY + SIGNUP_NOTIFY_EMAIL, optional
 *             SIGNUP_NOTIFY_EMAIL_FROM (default: Resend's test sender)
 *
 * Every sender returns an id it can use to update its message later, or null
 * when it failed. None of them throw.
 */

export type Field = { name: string; value: string };

export interface Announcement {
  /** "signup": a new account. "profile": the same account finished onboarding. */
  stage: "signup" | "profile";
  name: string;
  fields: Field[];
  photoURL?: string;
  createdAt?: Date;
}

const COLOR_NEW = 0x5865f2;
const COLOR_ONBOARDED = 0x57f287;

const RETRY_DELAYS_MS = [400, 1200];

/**
 * One request, retried twice when the connection drops or the service is
 * briefly unavailable (429 / 5xx). Vercel's Hong Kong region sometimes has
 * its connection to api.telegram.org reset; a retry gets through.
 */
async function call(
  label: string,
  url: string,
  init: RequestInit,
): Promise<Response | null> {
  for (let attempt = 0; ; attempt++) {
    let retryable = false;
    try {
      const res = await fetch(url, init);
      if (res.ok) return res;
      retryable = res.status === 429 || res.status >= 500;
      console.error(
        `${label} failed (attempt ${attempt + 1}):`,
        res.status,
        (await res.text()).slice(0, 500),
      );
    } catch (error) {
      retryable = true;
      console.error(`${label} failed (attempt ${attempt + 1}):`, error);
    }
    if (!retryable || attempt >= RETRY_DELAYS_MS.length) return null;
    await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
  }
}

/* ----------------------------- Discord ----------------------------- */

export const discordEnabled = () => !!process.env.DISCORD_SIGNUP_WEBHOOK_URL;

function mentionId(): string | null {
  const id = process.env.DISCORD_SIGNUP_MENTION_ID?.trim();
  return id && /^\d{15,21}$/.test(id) ? id : null;
}

/** Posts the message, or edits `messageId` when given. */
export async function sendDiscord(
  a: Announcement,
  messageId?: string,
): Promise<string | null> {
  const webhookUrl = process.env.DISCORD_SIGNUP_WEBHOOK_URL;
  if (!webhookUrl) return null;
  const ping = mentionId();
  const editing = !!messageId && /^\d+$/.test(messageId);

  const res = await call(
    `Discord signup webhook`,
    editing ? `${webhookUrl}/messages/${messageId}` : `${webhookUrl}?wait=true`,
    {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: ping ? `<@${ping}> New signup!` : "New signup!",
        // Only the configured person may be pinged, never by a user's name.
        allowed_mentions: { parse: [], users: ping ? [ping] : [] },
        embeds: [
          {
            title: "🎉 New Mori Prep user",
            description:
              a.stage === "signup"
                ? "Onboarding not finished yet."
                : "✅ Finished onboarding.",
            color: a.stage === "signup" ? COLOR_NEW : COLOR_ONBOARDED,
            fields: a.fields
              .slice(0, 25)
              .map((f) => ({ ...f, inline: f.name !== "UID" })),
            thumbnail: a.photoURL ? { url: a.photoURL } : undefined,
            timestamp: a.createdAt?.toISOString(),
          },
        ],
      }),
    },
  );
  if (!res) return null;
  if (editing) return messageId!;
  const message = (await res.json().catch(() => null)) as {
    id?: string;
  } | null;
  return message?.id ?? "";
}

/* ----------------------------- Telegram ---------------------------- */

export const telegramEnabled = () =>
  !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHAT_ID;

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Sends the message, or edits `messageId` when given. */
export async function sendTelegram(
  a: Announcement,
  messageId?: string,
): Promise<string | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return null;

  const status =
    a.stage === "signup"
      ? "Onboarding not finished yet."
      : "✅ Finished onboarding.";
  const text = [
    `<b>🎉 New Mori Prep user</b>`,
    `<i>${status}</i>`,
    "",
    ...a.fields.map(
      (f) => `<b>${escapeHtml(f.name)}:</b> ${escapeHtml(f.value)}`,
    ),
  ].join("\n");

  const editing = !!messageId;
  const res = await call(
    "Telegram signup message",
    `https://api.telegram.org/bot${token}/${editing ? "editMessageText" : "sendMessage"}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        ...(editing ? { message_id: Number(messageId) } : {}),
        text,
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
      }),
    },
  );
  if (!res) return null;
  if (editing) return messageId!;
  const body = (await res.json().catch(() => null)) as {
    result?: { message_id?: number };
  } | null;
  return body?.result?.message_id ? String(body.result.message_id) : "";
}

/* ------------------------------ Email ------------------------------ */

export const emailEnabled = () =>
  !!process.env.RESEND_API_KEY && !!process.env.SIGNUP_NOTIFY_EMAIL;

/** Emails one message per stage (emails cannot be edited). */
export async function sendEmail(a: Announcement): Promise<string | null> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.SIGNUP_NOTIFY_EMAIL;
  if (!apiKey || !to) return null;
  const from =
    process.env.SIGNUP_NOTIFY_EMAIL_FROM || "Mori Prep <onboarding@resend.dev>";

  const { subject, html, text } = renderSignupAlertEmail(a);

  const res = await call("Signup email", "https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: to
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      subject,
      html,
      text,
    }),
  });
  if (!res) return null;
  const body = (await res.json().catch(() => null)) as { id?: string } | null;
  return body?.id ?? "";
}

export const anyChannelEnabled = () =>
  discordEnabled() || telegramEnabled() || emailEnabled();
