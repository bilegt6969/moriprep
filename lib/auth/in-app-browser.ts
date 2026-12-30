/**
 * Google refuses to sign people in inside browsers built into other apps
 * ("Error 403: disallowed_useragent"). Returns the app's name when the visitor
 * is in one, so the page can point them to email or a real browser.
 */
const APPS: [RegExp, string][] = [
  [/Instagram/i, "Instagram"],
  [/Messenger|MessengerForiOS|Orca-Android/i, "Messenger"],
  [/FBAN|FBAV|FB_IAB/i, "Facebook"],
  [/BytedanceWebview|musical_ly|TikTok/i, "TikTok"],
  [/\bLine\//i, "LINE"],
  [/MicroMessenger/i, "WeChat"],
];

export function inAppBrowserName(userAgent: string): string | null {
  return APPS.find(([pattern]) => pattern.test(userAgent))?.[1] ?? null;
}
