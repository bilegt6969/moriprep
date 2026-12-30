/**
 * HTML emails, built for Gmail and other clients: tables, inline styles,
 * hosted PNG images only (Gmail drops <style> blocks in some views and never
 * shows SVG). Tokens follow DESIGN.md.
 *
 * The one distinctive touch: the Mori Prep logo is a postage stamp, so every
 * email wears it in the top-right corner, like a stamp on a letter.
 */

import type { WeekSummary } from "@/lib/progress/summary";

export const SITE_URL = "https://www.moriprep.xyz";
const STAMP_URL = `${SITE_URL}/logo/logo-96.png`;

const INK = "#1d1d1f";
const INK_2 = "#6e6e73";
const INK_3 = "#86868b";
const MIST = "#f5f5f7";
const HAIRLINE = "#e8e8ed";
const ACTION = "#0071e3";
const NEW_HUE = "#0a7cff";
const DONE_HUE = "#34c759";

const FONT =
  "-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Pro Display','Helvetica Neue',Helvetica,Arial,sans-serif";

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Text that shows next to the subject in the inbox, hidden in the email. */
function preheader(text: string) {
  return `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escapeHtml(text)}${"&#847;&zwnj;&nbsp;".repeat(40)}</div>`;
}

/** The letter: a white sheet on mist, stamp in the corner, footer below. */
function letter({
  preview,
  body,
  footer,
}: {
  preview: string;
  body: string;
  footer: string;
}) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Mori Prep</title>
</head>
<body style="margin:0;padding:0;background:${MIST};-webkit-text-size-adjust:100%">
${preheader(preview)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${MIST}" style="background:${MIST}">
  <tr><td align="center" style="padding:48px 16px 40px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px">
      <tr><td bgcolor="#ffffff" style="background:#ffffff;border-radius:28px;padding:40px 32px 40px;font-family:${FONT};color:${INK}">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td valign="middle" style="font-family:${FONT};font-size:17px;line-height:1.3;font-weight:600;letter-spacing:-0.02em;color:${INK}">Mori Prep</td>
            <td valign="top" align="right" width="52"><img src="${STAMP_URL}" width="52" height="48" alt="" style="display:block;border:0;width:52px;height:48px"></td>
          </tr>
        </table>
        ${body}
      </td></tr>
      <tr><td style="padding:24px 32px 0;font-family:${FONT};font-size:12px;line-height:1.5;color:${INK_3}">
        ${footer}
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

/* --------------------------- Verification code --------------------------- */

export function renderCodeEmail(code: string) {
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;

  // Six raised keys on a mist tray: the same white boxes the sign-up screen
  // shows, with the same gap after the third digit.
  const cells = code
    .split("")
    .map((digit, i) => {
      const gap = i === 2 ? 14 : i < code.length - 1 ? 6 : 0;
      return (
        `<td width="44" height="52" align="center" valign="middle" bgcolor="#ffffff" style="background:#ffffff;border:1px solid ${HAIRLINE};border-radius:12px;width:44px;height:52px;box-shadow:0 1px 2px rgba(0,0,0,0.04);font-family:${FONT};font-size:28px;line-height:52px;font-weight:600;color:${INK};font-variant-numeric:tabular-nums">${digit}</td>` +
        (gap
          ? `<td width="${gap}" style="width:${gap}px;font-size:0;line-height:0">&nbsp;</td>`
          : "")
      );
    })
    .join("");

  const body = `
        <h1 style="margin:48px 0 0;font-family:${FONT};font-size:32px;line-height:1.1;font-weight:600;letter-spacing:-0.02em;color:${INK}">Finish creating your account</h1>
        <p style="margin:14px 0 0;font-family:${FONT};font-size:17px;line-height:1.47;letter-spacing:-0.022em;color:${INK_2}">Type this code on the sign-up page to confirm it's your email.</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0 0">
          <tr><td align="center" bgcolor="${MIST}" style="background:${MIST};border-radius:22px;padding:24px 12px 22px">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>${cells}</tr>
            </table>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 0">
              <tr><td bgcolor="${INK}" style="background:${INK};border-radius:980px">
                <a href="${SITE_URL}/copy-code#${code}" style="display:inline-block;padding:10px 20px;font-family:${FONT};font-size:14px;line-height:20px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:980px">Copy code</a>
              </td></tr>
            </table>
            <p style="margin:14px 0 0;font-family:${FONT};font-size:13px;line-height:1.38;color:${INK_3}">Works for 10 minutes</p>
          </td></tr>
        </table>
        <p style="margin:32px 0 0;font-family:${FONT};font-size:14px;line-height:1.5;color:${INK_2}">Didn't try to sign up for Mori Prep? You can ignore this email.</p>`;

  const footer = `<a href="${SITE_URL}" style="color:${INK_3};text-decoration:none">Mori Prep</a>, free Digital SAT prep.`;

  return {
    subject: `${spaced} is your Mori Prep code`,
    html: letter({
      preview: `${spaced} is your code. It works for 10 minutes.`,
      body,
      footer,
    }),
    text: `Finish creating your Mori Prep account\n\nYour code: ${spaced}\n\nIt works for 10 minutes. If you didn't try to sign up for Mori Prep, you can ignore this email.\n\n${SITE_URL}`,
  };
}

/* ----------------------------- New-user alert ---------------------------- */

export interface AlertEmailInput {
  stage: "signup" | "profile";
  name: string;
  fields: { name: string; value: string }[];
  photoURL?: string;
  createdAt?: Date;
}

const FIREBASE_USERS_URL =
  "https://console.firebase.google.com/project/bytecode-c55af/authentication/users";

function formatTime(date?: Date) {
  if (!date) return null;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ulaanbaatar",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function renderSignupAlertEmail(a: AlertEmailInput) {
  const isNew = a.stage === "signup";
  const email = a.fields.find((f) => f.name === "Email")?.value;
  // Name and email lead the email, so they're left out of the rows below.
  const rows = a.fields.filter((f) => f.name !== "Name" && f.name !== "Email");
  const when = formatTime(a.createdAt);
  const initial = escapeHtml((a.name.trim()[0] ?? "?").toUpperCase());

  const avatar = a.photoURL
    ? `<img src="${escapeHtml(a.photoURL)}" width="56" height="56" alt="" style="display:block;border:0;width:56px;height:56px;border-radius:28px">`
    : `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="56" height="56" align="center" valign="middle" bgcolor="${MIST}" style="background:${MIST};width:56px;height:56px;border-radius:28px;font-family:${FONT};font-size:22px;font-weight:600;color:${INK_2}">${initial}</td></tr></table>`;

  const ACCOUNT_FIELDS = new Set(["Signed up with", "Email verified", "UID"]);
  const groups = [
    { title: "Account", items: rows.filter((f) => ACCOUNT_FIELDS.has(f.name)) },
    {
      title: "Onboarding answers",
      items: rows.filter((f) => !ACCOUNT_FIELDS.has(f.name)),
    },
  ].filter((g) => g.items.length);

  const rowHtml = groups
    .map(
      (g, gi) => `
          <tr><td colspan="2" style="padding:${gi ? 28 : 0}px 0 4px;font-family:${FONT};font-size:13px;line-height:1.38;font-weight:600;color:${INK}">${g.title}</td></tr>${g.items
            .map(
              (f) => `
          <tr>
            <td valign="top" style="padding:11px 16px 11px 0;border-top:1px solid ${HAIRLINE};font-family:${FONT};font-size:14px;line-height:1.43;color:${INK_2};white-space:nowrap">${escapeHtml(f.name)}</td>
            <td valign="top" align="right" style="padding:11px 0;border-top:1px solid ${HAIRLINE};font-family:${FONT};font-size:14px;line-height:1.43;color:${f.name === "UID" ? INK_3 : INK};word-break:break-all">${escapeHtml(f.value)}</td>
          </tr>`,
            )
            .join("")}`,
    )
    .join("");

  const status = isNew ? "New sign-up" : "Finished onboarding";
  const hue = isNew ? NEW_HUE : DONE_HUE;

  const body = `
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:48px 0 0">
          <tr>
            <td valign="middle" style="padding-right:8px"><div style="width:8px;height:8px;border-radius:4px;background:${hue};font-size:0;line-height:0">&nbsp;</div></td>
            <td valign="middle" style="font-family:${FONT};font-size:14px;line-height:1;font-weight:600;color:${hue}">${status}</td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 0">
          <tr>
            <td width="56" valign="middle" style="width:56px;padding-right:16px">${avatar}</td>
            <td valign="middle">
              <div style="font-family:${FONT};font-size:24px;line-height:1.17;font-weight:600;letter-spacing:-0.01em;color:${INK};word-break:break-word">${escapeHtml(a.name)}</div>
              ${email ? `<div style="margin-top:4px;font-family:${FONT};font-size:15px;line-height:1.4;color:${INK_2};word-break:break-all">${escapeHtml(email)}</div>` : ""}
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0 0">${rowHtml}
        </table>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0 0">
          <tr><td bgcolor="${ACTION}" style="background:${ACTION};border-radius:980px">
            <a href="${FIREBASE_USERS_URL}" style="display:inline-block;padding:12px 22px;font-family:${FONT};font-size:15px;line-height:20px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:980px">Open users in Firebase</a>
          </td></tr>
        </table>`;

  const footer = [
    when ? `Account created ${escapeHtml(when)}, Ulaanbaatar time.` : "",
    isNew ? "Their onboarding answers come in a second email." : "",
  ]
    .filter(Boolean)
    .join(" ");

  const subject = isNew
    ? `New user: ${a.name}`
    : `${a.name} finished onboarding`;

  return {
    subject,
    html: letter({
      preview: isNew
        ? `${email ?? a.name} just created an account.`
        : `${a.name} answered the onboarding questions.`,
      body,
      footer,
    }),
    text: [
      `${status}: ${a.name}`,
      email ?? "",
      "",
      ...rows.map((f) => `${f.name}: ${f.value}`),
      "",
      when ? `Account created ${when}, Ulaanbaatar time.` : "",
      FIREBASE_USERS_URL,
    ]
      .filter((l, i, all) => l || all[i - 1])
      .join("\n"),
  };
}

/* ------------------------------ Weekly email ----------------------------- */

export function renderWeeklyEmail({
  name,
  week,
  unsubscribe,
}: {
  name: string | null;
  week: WeekSummary;
  unsubscribe: string;
}) {
  const questions = `${week.answered} ${week.answered === 1 ? "question" : "questions"}`;
  const heading = week.answered
    ? `You answered ${questions} this week`
    : "A new week, a fresh start";
  const compare =
    week.answered && week.answeredBefore
      ? week.answered > week.answeredBefore
        ? `That's ${week.answered - week.answeredBefore} more than last week.`
        : week.answered < week.answeredBefore
          ? `Last week it was ${week.answeredBefore}.`
          : "The same as last week."
      : week.answered
        ? `You practiced on ${week.activeDays} of 7 days.`
        : "You didn't practice this week. Ten questions today is enough to get going again.";

  const rows: [string, string][] = [];
  if (week.accuracy !== null) rows.push(["Correct this week", `${week.accuracy}%`]);
  if (week.streak > 0) rows.push(["Streak", `${week.streak} ${week.streak === 1 ? "day" : "days"}`]);
  if (week.weakest) rows.push(["Work on next", `${week.weakest.domain} (${week.weakest.accuracy}%)`]);
  if (week.daysToTest !== null) {
    rows.push(["Your test", week.daysToTest === 0 ? "Today. Good luck!" : `In ${week.daysToTest} ${week.daysToTest === 1 ? "day" : "days"}`]);
  }

  const rowHtml = rows
    .map(
      ([label, value]) => `
          <tr>
            <td valign="top" style="padding:13px 16px 13px 0;border-top:1px solid ${HAIRLINE};font-family:${FONT};font-size:15px;line-height:1.43;color:${INK_2};white-space:nowrap">${escapeHtml(label)}</td>
            <td valign="top" align="right" style="padding:13px 0;border-top:1px solid ${HAIRLINE};font-family:${FONT};font-size:15px;line-height:1.43;font-weight:600;color:${INK}">${escapeHtml(value)}</td>
          </tr>`,
    )
    .join("");

  const body = `
        <h1 style="margin:48px 0 0;font-family:${FONT};font-size:32px;line-height:1.1;font-weight:600;letter-spacing:-0.02em;color:${INK}">${heading}</h1>
        <p style="margin:14px 0 0;font-family:${FONT};font-size:17px;line-height:1.47;letter-spacing:-0.022em;color:${INK_2}">${name ? `Hi ${escapeHtml(name)}. ` : ""}${escapeHtml(compare)}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0 0">${rowHtml}
        </table>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0 0">
          <tr><td bgcolor="${ACTION}" style="background:${ACTION};border-radius:980px">
            <a href="${SITE_URL}/question-rush/daily" style="display:inline-block;padding:12px 22px;font-family:${FONT};font-size:15px;line-height:20px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:980px">Start today's questions</a>
          </td></tr>
        </table>`;

  return {
    subject: week.answered ? `Your week: ${questions}` : "Ready for a new week?",
    html: letter({
      preview: compare,
      body,
      footer: `You turned on this weekly email in your Mori Prep account. <a href="${escapeHtml(unsubscribe)}" style="color:${INK_3}">Stop it</a>.`,
    }),
    text: [
      heading,
      compare,
      "",
      ...rows.map(([label, value]) => `${label}: ${value}`),
      "",
      `Start today's questions: ${SITE_URL}/question-rush/daily`,
      `Stop this email: ${unsubscribe}`,
    ].join("\n"),
  };
}
