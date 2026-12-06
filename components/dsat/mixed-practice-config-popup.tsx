"use client";

import {
  CheckRow,
  ConfigSheet,
  DifficultyPicker,
  Section,
  Seg,
  SheetFooter,
  TextBtn,
  toggleValue,
} from "@/components/dsat/config-sheet";
import {
  defaultMix,
  MATH_DOMAINS,
  MIX_CONFIG_KEY,
  MIX_LENGTHS,
  normalizeMix,
  RW_DOMAINS,
  type MixConfig,
} from "@/lib/dsat/mix-config";
import { HUES } from "components/mp/kit";
import { useCallback, useEffect, useState } from "react";

type Breakdown = {
  domains: Record<string, { total: number }>;
  difficulties: Record<string, number>;
};

const DIFFICULTY_COLORS: Record<string, string> = {
  Easy: HUES.green.c,
  Medium: HUES.yellow.c,
  Hard: HUES.orange.c,
};

const displayDomain = (d: string) =>
  d === "Standard English Convention" ? "Standard English Conventions" : d;

function useBreakdown(url: string, enabled: boolean) {
  const [data, setData] = useState<Breakdown | null>(null);
  useEffect(() => {
    if (!enabled || data) return;
    let off = false;
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => !off && j?.domains && setData(j))
      .catch(() => {
        // Counts are a nice-to-have; the setup works without them.
      });
    return () => {
      off = true;
    };
  }, [url, enabled, data]);
  return data;
}

/** Setup for practicing Reading & Writing and Math together. */
export function MixedPracticeConfigPopup({
  isOpen,
  onClose,
  onStartPractice,
}: {
  isOpen: boolean;
  onClose: () => void;
  onStartPractice: (config: MixConfig) => void;
}) {
  const [config, setConfig] = useState<MixConfig>(defaultMix);
  const [starting, setStarting] = useState(false);
  const rw = useBreakdown("/api/questions?breakdown=true", isOpen);
  const math = useBreakdown("/api/questions?test=Math&breakdown=true", isOpen);

  // Restore the last setup.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(MIX_CONFIG_KEY);
      if (raw) setConfig(normalizeMix(JSON.parse(raw)));
    } catch {
      // Bad or blocked storage: keep the defaults.
    }
  }, []);

  useEffect(() => {
    if (isOpen) setStarting(false);
  }, [isOpen]);

  const set = useCallback(
    <K extends keyof MixConfig>(k: K, v: MixConfig[K]) =>
      setConfig((c) => ({ ...c, [k]: v })),
    [],
  );

  const difficultyCounts =
    rw && math
      ? Object.fromEntries(
          ["Easy", "Medium", "Hard"].map((d) => [
            d,
            (rw.difficulties[d] ?? 0) + (math.difficulties[d] ?? 0),
          ]),
        )
      : undefined;

  const half = config.length / 2;
  const hint =
    config.difficulties.length === 0
      ? "Pick at least one difficulty."
      : config.rwDomains.length === 0
        ? "Pick at least one Reading & Writing domain."
        : config.mathDomains.length === 0
          ? "Pick at least one Math domain."
          : null;
  const d = defaultMix();
  const isDefault =
    config.length === d.length &&
    config.difficulties.length === d.difficulties.length &&
    config.rwDomains.length === d.rwDomains.length &&
    config.mathDomains.length === d.mathDomains.length;

  const start = () => {
    if (hint || starting) return;
    setStarting(true);
    try {
      localStorage.setItem(MIX_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Not remembered next time; the session still starts.
    }
    onStartPractice(config);
  };

  const domainList = (
    domains: string[],
    selected: string[],
    key: "rwDomains" | "mathDomains",
    color: string,
    counts: Breakdown | null,
  ) => (
    <div className="overflow-hidden rounded-2xl bg-[var(--mp-panel)]">
      {domains.map((domain, i) => {
        const total = counts?.domains[domain]?.total;
        return (
          <div key={domain} className={i ? "border-t border-black/[0.05]" : ""}>
            <CheckRow
              state={selected.includes(domain)}
              color={color}
              label={displayDomain(domain)}
              sub={
                total != null
                  ? `${total.toLocaleString()} questions`
                  : undefined
              }
              onToggle={() => set(key, toggleValue(selected, domain))}
            />
          </div>
        );
      })}
    </div>
  );

  return (
    <ConfigSheet
      isOpen={isOpen}
      onClose={onClose}
      eyebrow="Both sections"
      eyebrowColor={HUES.purple.c}
      title="Mix Reading & Writing and Math"
      footer={
        <SheetFooter
          value={String(config.length)}
          unit="questions"
          dim={Boolean(hint)}
          hint={hint}
          isDefault={isDefault}
          defaultNote={`${half} Reading & Writing + ${half} Math, alternating`}
          onReset={() => setConfig(defaultMix())}
          starting={starting}
          canStart={!hint && !starting}
          onStart={start}
        />
      }
    >
      <Section title="Length" note={`${half} from each section`}>
        <Seg
          label="Questions"
          value={String(config.length)}
          onChange={(v) => set("length", Number(v) as MixConfig["length"])}
          options={MIX_LENGTHS.map((n) => ({
            value: String(n),
            label: `${n} questions`,
          }))}
        />
      </Section>

      <Section title="Difficulty" note={`${config.difficulties.length} of 3`}>
        <DifficultyPicker
          value={config.difficulties}
          onChange={(v) => set("difficulties", v)}
          counts={difficultyCounts}
          hues={DIFFICULTY_COLORS}
        />
      </Section>

      <Section
        title="Reading & Writing"
        note={`${config.rwDomains.length} of ${RW_DOMAINS.length} domains`}
        action={
          <span className="flex gap-1">
            <TextBtn
              onClick={() => set("rwDomains", [...RW_DOMAINS])}
              disabled={config.rwDomains.length === RW_DOMAINS.length}
            >
              All
            </TextBtn>
            <TextBtn
              onClick={() => set("rwDomains", [])}
              disabled={config.rwDomains.length === 0}
            >
              None
            </TextBtn>
          </span>
        }
      >
        {domainList(
          RW_DOMAINS,
          config.rwDomains,
          "rwDomains",
          HUES.green.c,
          rw,
        )}
      </Section>

      <Section
        title="Math"
        note={`${config.mathDomains.length} of ${MATH_DOMAINS.length} domains`}
        action={
          <span className="flex gap-1">
            <TextBtn
              onClick={() => set("mathDomains", [...MATH_DOMAINS])}
              disabled={config.mathDomains.length === MATH_DOMAINS.length}
            >
              All
            </TextBtn>
            <TextBtn
              onClick={() => set("mathDomains", [])}
              disabled={config.mathDomains.length === 0}
            >
              None
            </TextBtn>
          </span>
        }
      >
        {domainList(
          MATH_DOMAINS,
          config.mathDomains,
          "mathDomains",
          HUES.blue.c,
          math,
        )}
      </Section>
    </ConfigSheet>
  );
}
