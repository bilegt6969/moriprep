/**
 * "Both sections" practice setup, shared by the setup panel and /question-rush/mix.
 * Everything round-trips through the URL so a mix can be reloaded or shared.
 */
import { domains as RW_DOMAINS } from "@/lib/dsat/domain-skills";
import { mathDomainSkills } from "@/lib/dsat/math-domain-skills";

export const MIX_LENGTHS = [10, 20, 40] as const;
export const MIX_DIFFICULTIES = ["Easy", "Medium", "Hard"];
export const MATH_DOMAINS = Object.keys(mathDomainSkills);
export { RW_DOMAINS };
export const MIX_CONFIG_KEY = "mori.mixConfig.v1";

export interface MixConfig {
  length: (typeof MIX_LENGTHS)[number];
  difficulties: string[];
  rwDomains: string[];
  mathDomains: string[];
}

export const defaultMix = (): MixConfig => ({
  length: 20,
  difficulties: [...MIX_DIFFICULTIES],
  rwDomains: [...RW_DOMAINS],
  mathDomains: [...MATH_DOMAINS],
});

const pick = (raw: unknown, allowed: string[]) =>
  Array.isArray(raw)
    ? raw.filter(
        (v): v is string => typeof v === "string" && allowed.includes(v),
      )
    : [];

/** Clean up anything (URL or storage); empty lists fall back to "all". */
export function normalizeMix(
  raw: Partial<Record<keyof MixConfig, unknown>>,
): MixConfig {
  const length = MIX_LENGTHS.find((l) => l === Number(raw.length)) ?? 20;
  const d = pick(raw.difficulties, MIX_DIFFICULTIES);
  const rw = pick(raw.rwDomains, RW_DOMAINS);
  const m = pick(raw.mathDomains, MATH_DOMAINS);
  return {
    length,
    difficulties: d.length ? d : [...MIX_DIFFICULTIES],
    rwDomains: rw.length ? rw : [...RW_DOMAINS],
    mathDomains: m.length ? m : [...MATH_DOMAINS],
  };
}

/** URL for a new mix. `id` makes every start a fresh session. */
export function mixHref(c: MixConfig, id: string) {
  const p = new URLSearchParams();
  p.set("n", String(c.length));
  p.set("d", c.difficulties.join(","));
  p.set("rw", c.rwDomains.join(","));
  p.set("m", c.mathDomains.join(","));
  p.set("id", id);
  return `/question-rush/mix?${p.toString()}`;
}

export function parseMixParams(sp: URLSearchParams): {
  config: MixConfig;
  id: string;
} {
  const list = (k: string) =>
    sp
      .get(k)
      ?.split(",")
      .map((s) => s.trim()) ?? [];
  return {
    config: normalizeMix({
      length: sp.get("n"),
      difficulties: list("d"),
      rwDomains: list("rw"),
      mathDomains: list("m"),
    }),
    id:
      (sp.get("id") ?? "").replace(/[^a-z0-9-]/gi, "").slice(0, 40) ||
      "default",
  };
}
