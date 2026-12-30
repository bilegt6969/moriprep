/** Splits "4^x = 8^(x − 1)" into plain and raised parts for <sup>. */
export function splitPowers(text: string): { text: string; sup: boolean }[] {
  const parts: { text: string; sup: boolean }[] = [];
  let last = 0;
  for (const m of text.matchAll(/\^(?:\(([^)]*)\)|([A-Za-z0-9]+))/g)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index), sup: false });
    parts.push({ text: m[1] ?? m[2], sup: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), sup: false });
  return parts;
}
