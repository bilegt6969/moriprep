"use client";

import { MathPracticeConfigPopup } from "@/components/dsat/math-practice-config-popup";
import { MixedPracticeConfigPopup } from "@/components/dsat/mixed-practice-config-popup";
import { RWPracticeConfigPopup } from "@/components/dsat/rw-practice-config-popup";
import { mixHref, type MixConfig } from "@/lib/dsat/mix-config";
import {
  PRACTICE_CONFIG_KEY,
  QUESTION_RUSH_LAST_SESSION_KEY,
  isQuestionRushSessionPath,
} from "@/lib/dsat/practice-session";
import { domainSkills, domains as rwDomains } from "@/lib/dsat/domain-skills";
import { mathDomainSkills } from "@/lib/dsat/math-domain-skills";
import {
  ArrowGlyph,
  CountUp,
  HUES,
  MpIcon,
  MpLaunch,
  MpPage,
  MpSection,
  MpSegmented,
  Rise,
  type Hue,
} from "components/mp/kit";
import {
  BookOpen,
  Calculator,
  ClipboardCheck,
  Library,
  Shuffle,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

// --- Types ---
interface PracticeConfig {
  difficulties: string[];
  domains: string[];
  skills: string[];
  statusFilter?: string;
  attemptFilter?: string;
}

interface Breakdown {
  total: number;
  domains: Record<string, { total: number; skills: Record<string, number> }>;
  difficulties: Record<string, number>;
}

type Section = "rw" | "math";

const SECTIONS: Record<
  Section,
  {
    title: string;
    hue: Hue;
    icon: typeof BookOpen;
    api: string;
    blurb: string;
    domainOrder: string[];
    skillOrder: Record<string, string[]>;
  }
> = {
  rw: {
    title: "Reading & Writing",
    hue: "green",
    icon: BookOpen,
    api: "/api/questions?breakdown=true",
    blurb: "Short passages, one question each. Four domains, ten skills.",
    domainOrder: rwDomains,
    skillOrder: domainSkills,
  },
  math: {
    title: "Math",
    hue: "blue",
    icon: Calculator,
    api: "/api/questions?test=Math&breakdown=true",
    blurb: "Algebra to trigonometry, with the Desmos calculator built in.",
    domainOrder: [
      "Algebra",
      "Advanced Math",
      "Problem-Solving and Data Analysis",
      "Geometry and Trigonometry",
    ],
    skillOrder: mathDomainSkills,
  },
};

const DIFF = [
  { key: "Easy", hue: "green" as const },
  { key: "Medium", hue: "yellow" as const },
  { key: "Hard", hue: "orange" as const },
];

// "Standard English Convention" is the data's spelling; show the official name.
const displayDomain = (d: string) =>
  d === "Standard English Convention" ? "Standard English Conventions" : d;

// --- Helpers ---
const buildPracticeUrl = (base: string, config: PracticeConfig) => {
  const params = new URLSearchParams();
  if (config.difficulties.length > 0)
    params.set("difficulties", config.difficulties.join(","));
  if (config.domains.length > 0)
    params.set("domains", config.domains.join(","));
  if (config.skills.length > 0) params.set("skills", config.skills.join(","));
  if (config.statusFilter && config.statusFilter !== "all")
    params.set("statusFilter", config.statusFilter);
  if (config.attemptFilter && config.attemptFilter !== "all")
    params.set("attemptFilter", config.attemptFilter);
  const qs = params.toString();
  return `${base}${qs ? `?${qs}` : ""}`;
};

function useBreakdown(url: string) {
  const [data, setData] = useState<Breakdown | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const json = await r.json();
        if (typeof json?.total !== "number") throw new Error("Bad breakdown");
        if (!cancelled) setData(json);
      })
      .catch((e) => {
        console.error("Could not load question counts:", e);
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);
  return { data, error };
}

// --- Section card ---
function SectionCard({
  section,
  data,
  error,
  onStart,
}: {
  section: Section;
  data: Breakdown | null;
  error: boolean;
  onStart: () => void;
}) {
  const s = SECTIONS[section];
  const diffTotal = data
    ? DIFF.reduce((n, d) => n + (data.difficulties[d.key] ?? 0), 0)
    : 0;
  return (
    <Rise className="mp-card flex flex-col">
      <div className="flex items-center gap-3">
        <MpIcon icon={s.icon} hue={s.hue} size={40} />
        <h2 className="text-[22px] font-semibold tracking-[-0.03em]">{s.title}</h2>
      </div>
      <div className="mt-8 flex items-baseline gap-2">
        {data ? (
          <CountUp value={data.total} className="mp-num text-[56px] md:text-[64px]" />
        ) : error ? (
          <span className="mp-num text-[56px] text-[var(--mp-faint)]">–</span>
        ) : (
          <span className="inline-block h-[56px] w-40 animate-pulse rounded-2xl bg-black/[0.06]" />
        )}
        <span className="text-[15px] font-medium text-[var(--mp-muted)]">questions</span>
      </div>
      <p className="mt-2 max-w-[32ch] text-[15px] leading-snug text-[var(--mp-muted)]">
        {error ? "Couldn't load the count. Practice still works." : s.blurb}
      </p>

      {/* Difficulty mix */}
      <div className="mt-6">
        <div className="flex h-2.5 gap-[3px] overflow-hidden rounded-full bg-black/[0.06]">
          {data &&
            DIFF.map((d) => {
              const n = data.difficulties[d.key] ?? 0;
              return n ? (
                <span
                  key={d.key}
                  className="h-full first:rounded-l-full last:rounded-r-full"
                  style={{ width: `${(n / diffTotal) * 100}%`, background: HUES[d.hue].c }}
                />
              ) : null;
            })}
        </div>
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[var(--mp-muted)]">
          {DIFF.map((d) => (
            <li key={d.key} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: HUES[d.hue].c }} />
              {d.key}
              <span className="font-semibold tabular-nums text-[var(--mp-ink)]">
                {data ? (data.difficulties[d.key] ?? 0).toLocaleString() : "–"}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        <button type="button" onClick={onStart} className="mp-btn mp-btn--ink mp-press">
          Set up practice
        </button>
        <span className="hidden text-[13px] text-[var(--mp-muted)] sm:inline">Pick domains, skills and difficulty</span>
      </div>
    </Rise>
  );
}

// --- Both sections (spans the row under the two section cards) ---
function BothCard({ total, onStart }: { total: number | null; onStart: () => void }) {
  return (
    <Rise className="mp-card flex flex-col gap-6 md:flex-row md:items-center lg:col-span-2">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <span className="relative mt-0.5 flex shrink-0" aria-hidden="true">
          <MpIcon icon={BookOpen} hue="green" size={40} />
          <MpIcon icon={Calculator} hue="blue" size={40} className="-ml-3 ring-[3px] ring-[var(--mp-panel)]" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[22px] font-semibold tracking-[-0.03em]">Both sections</h2>
          <p className="mt-1 max-w-[46ch] text-[15px] leading-snug text-[var(--mp-muted)]">
            Reading &amp; Writing and Math together, alternating question by question, like switching gears on test day.
            {total ? ` Draws from all ${total.toLocaleString()} questions.` : ""}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 md:shrink-0">
        <button type="button" onClick={onStart} className="mp-btn mp-btn--ink mp-press">
          <Shuffle className="h-4 w-4" />
          Set up mixed practice
        </button>
      </div>
    </Rise>
  );
}

// --- Skill tree (OnePrep-style: domain → skill with counts) ---
function SkillTree({
  section,
  data,
  onPick,
}: {
  section: Section;
  data: Breakdown | null;
  onPick: (domain: string, skill?: string) => void;
}) {
  const s = SECTIONS[section];
  const h = HUES[s.hue];
  const domains = s.domainOrder.filter((d) => !data || data.domains[d]);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {domains.map((domain) => {
        const info = data?.domains[domain];
        const skills = s.skillOrder[domain] ?? Object.keys(info?.skills ?? {});
        return (
          <div key={domain} className="mp-card flex flex-col !p-0">
            <button
              type="button"
              onClick={() => onPick(domain)}
              className="mp-press group flex items-center justify-between gap-4 px-6 pb-4 pt-6 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
              style={{ ["--tw-ring-color" as string]: h.c }}
            >
              <span className="min-w-0">
                <span className="block text-[18px] font-semibold leading-tight tracking-[-0.025em]">
                  {displayDomain(domain)}
                </span>
                <span className="mt-1 block text-[13px] text-[var(--mp-muted)]">
                  {info ? `${info.total.toLocaleString()} questions` : "Loading…"} · practice all
                </span>
              </span>
              <span
                aria-hidden="true"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white transition-transform duration-300 group-hover:translate-x-0.5"
                style={{ color: h.c }}
              >
                <ArrowGlyph />
              </span>
            </button>
            <ul className="mx-3 mb-3 overflow-hidden rounded-[18px] bg-white shadow-[0_0_0_1px_var(--mp-line)]">
              {skills.map((skill) => {
                const n = info?.skills[skill];
                return (
                  <li key={skill} className="border-t border-[var(--mp-line)] first:border-t-0">
                    <button
                      type="button"
                      onClick={() => onPick(domain, skill)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left outline-none transition-colors hover:bg-[var(--mp-panel)] focus-visible:bg-[var(--mp-panel)] active:bg-[#ececef]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: h.c }} />
                        <span className="text-[14px] font-medium leading-snug tracking-[-0.01em]">{skill}</span>
                      </span>
                      <span className="shrink-0 text-[13px] font-semibold tabular-nums text-[var(--mp-muted)]">
                        {n != null ? n.toLocaleString() : ""}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

// --- Main component ---
export function DSATPracticeCards() {
  const router = useRouter();
  const [isRWConfigPopupOpen, setIsRWConfigPopupOpen] = useState(false);
  const [isMathConfigPopupOpen, setIsMathConfigPopupOpen] = useState(false);
  const [isMixConfigPopupOpen, setIsMixConfigPopupOpen] = useState(false);
  const [section, setSection] = useState<Section>("rw");
  const rw = useBreakdown(SECTIONS.rw.api);
  const math = useBreakdown(SECTIONS.math.api);

  useEffect(() => {
    const configure = new URLSearchParams(window.location.search).get("configure");
    if (configure === "rw") setIsRWConfigPopupOpen(true);
    if (configure === "mix") setIsMixConfigPopupOpen(true);
    if (configure === "math") setIsMathConfigPopupOpen(true);
  }, []);

  const handleStartMix = (config: MixConfig) => {
    // A fresh id per start, so a new setup never resumes an old session.
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    router.push(mixHref(config, id));
  };

  const handleStartRWPractice = (config: PracticeConfig) => {
    const practicePath = buildPracticeUrl("/question-rush/rw", config);
    let resumePath: string | null = null;

    try {
      localStorage.setItem(PRACTICE_CONFIG_KEY, JSON.stringify(config));

      const savedPath = localStorage.getItem(QUESTION_RUSH_LAST_SESSION_KEY);
      if (isQuestionRushSessionPath(savedPath)) {
        const savedUrl = new URL(savedPath, window.location.origin);
        const requestedUrl = new URL(practicePath, window.location.origin);
        const getEffectiveConfig = (url: URL) => {
          const selectedDomains = (
            url.searchParams.get("domains")?.split(",") ??
            url.searchParams.get("domain")?.split(",") ??
            rwDomains
          ).map((domain) =>
            domain === "Standard English Conventions"
              ? "Standard English Convention"
              : domain,
          );
          const selectedDifficulties = url.searchParams
            .get("difficulties")
            ?.split(",") ??
            url.searchParams.get("difficulty")?.split(",") ?? [
              "Easy",
              "Medium",
              "Hard",
            ];
          const selectedSkills =
            url.searchParams.get("skills")?.split(",") ??
            selectedDomains.flatMap((domain) => domainSkills[domain] ?? []);

          return {
            domains: selectedDomains,
            difficulties: selectedDifficulties,
            skills: selectedSkills,
            statusFilter: url.searchParams.get("statusFilter") ?? "all",
            attemptFilter: url.searchParams.get("attemptFilter") ?? "all",
          };
        };
        const savedConfig = getEffectiveConfig(savedUrl);
        const requestedConfig = getEffectiveConfig(requestedUrl);
        const sameValues = (left: string[], right: string[]) => {
          if (left.length !== right.length) return false;
          const sortedRight = [...right].sort();
          return [...left]
            .sort()
            .every((value, index) => value === sortedRight[index]);
        };
        const sameConfig =
          sameValues(savedConfig.domains, requestedConfig.domains) &&
          sameValues(savedConfig.difficulties, requestedConfig.difficulties) &&
          sameValues(savedConfig.skills, requestedConfig.skills) &&
          savedConfig.statusFilter === requestedConfig.statusFilter &&
          savedConfig.attemptFilter === requestedConfig.attemptFilter;

        if (
          sameConfig &&
          savedUrl.searchParams.has("question_id") &&
          savedUrl.searchParams.get("warmup") !== "1"
        ) {
          resumePath = savedPath;
        }
      }

      if (!resumePath) {
        localStorage.setItem(QUESTION_RUSH_LAST_SESSION_KEY, practicePath);
      }
    } catch (error) {
      console.error(
        "Error saving or resuming Reading & Writing practice:",
        error,
      );
    }

    router.push(resumePath ?? practicePath);
  };

  const handleStartMathPractice = (config: PracticeConfig) =>
    router.push(buildPracticeUrl("/question-rush/math", config));

  const pickSkill = (domain: string, skill?: string) => {
    const skills = skill
      ? [skill]
      : (SECTIONS[section].skillOrder[domain] ?? []);
    const config: PracticeConfig = { difficulties: [], domains: [domain], skills };
    if (section === "rw") handleStartRWPractice(config);
    else handleStartMathPractice(config);
  };

  const totalAll = useMemo(
    () => (rw.data && math.data ? rw.data.total + math.data.total : null),
    [rw.data, math.data],
  );

  return (
    <>
      <MpPage>
        <Rise as="header" className="mb-10 flex items-end justify-between gap-6 md:mb-14">
          <div className="min-w-0 max-w-[44rem]">
            <p className="mp-eyebrow mb-3" style={{ color: HUES.orange.c }}>
              Question Rush
            </p>
            <h1 className="mp-display">Practice every skill on the test.</h1>
            <p className="mp-lede mt-4 max-w-[34rem]">
              {totalAll
                ? `${totalAll.toLocaleString()} official-format Digital SAT questions, sorted the way the test is.`
                : "Official-format Digital SAT questions, sorted the way the test is."}{" "}
              Pick a section, a domain or a single skill.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => router.push("/question-rush/daily")}
                className="mp-btn mp-btn--ink mp-press"
              >
                <Zap className="h-4 w-4" fill="currentColor" />
                Start today&apos;s mix
              </button>
              <button
                type="button"
                onClick={() => router.push("/question-rush/math/question-bank")}
                className="mp-btn mp-btn--soft mp-press"
              >
                Browse the math bank
              </button>
            </div>
          </div>
          <img
            src="/character/student.png"
            alt=""
            className="pointer-events-none hidden w-[170px] shrink-0 select-none object-contain lg:block"
          />
        </Rise>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SectionCard section="rw" data={rw.data} error={rw.error} onStart={() => setIsRWConfigPopupOpen(true)} />
          <SectionCard section="math" data={math.data} error={math.error} onStart={() => setIsMathConfigPopupOpen(true)} />
          <BothCard
            total={rw.data && math.data ? rw.data.total + math.data.total : null}
            onStart={() => setIsMixConfigPopupOpen(true)}
          />
        </div>

        <MpSection
          title="Browse by skill."
          sub="Tap a domain to practice all of it, or a single skill to focus."
          action={
            <MpSegmented<Section>
              label="Section"
              value={section}
              onChange={setSection}
              options={[
                { value: "rw", label: "Reading & Writing" },
                { value: "math", label: "Math" },
              ]}
            />
          }
        >
          <SkillTree
            section={section}
            data={section === "rw" ? rw.data : math.data}
            onPick={pickSkill}
          />
        </MpSection>

        <MpSection title="More ways to practice.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <MpLaunch href="/question-rush/daily" hue="orange" icon={Zap} title="Daily Mix" desc="20 questions a day, 10 from each section." meta="20 a day" />
            <MpLaunch href="/question-rush/math/question-bank" hue="blue" icon={Library} title="Math question bank" desc="Every math question in one list. Filter, search, jump in." />
            <MpLaunch href="/practice-test" hue="purple" icon={ClipboardCheck} title="Full practice tests" desc="Timed modules, adaptive routing and a scaled score." />
          </div>
        </MpSection>
      </MpPage>

      <RWPracticeConfigPopup
        isOpen={isRWConfigPopupOpen}
        onClose={() => setIsRWConfigPopupOpen(false)}
        onStartPractice={handleStartRWPractice}
      />
      <MixedPracticeConfigPopup
        isOpen={isMixConfigPopupOpen}
        onClose={() => setIsMixConfigPopupOpen(false)}
        onStartPractice={handleStartMix}
      />
      <MathPracticeConfigPopup
        isOpen={isMathConfigPopupOpen}
        onClose={() => setIsMathConfigPopupOpen(false)}
        onStartPractice={handleStartMathPractice}
      />
    </>
  );
}
