"use client";

import {
  Box,
  ConfigSheet,
  DifficultyPicker,
  Section,
  SheetFooter,
  TextBtn,
  toggleValue,
} from "@/components/dsat/config-sheet";
import {
  mathAllSkills,
  mathDomainSkills,
  mathDomains,
} from "@/lib/dsat/math-domain-skills";
import { HUES, type Hue } from "components/mp/kit";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

interface MathPracticeConfigPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onStartPractice: (config: MathPracticeConfig) => void;
}

interface MathPracticeConfig {
  difficulties: string[];
  domains: string[];
  skills: string[];
  statusFilter: string;
  attemptFilter: string;
}

type Breakdown = {
  total: number;
  domains: Record<string, { total: number; skills: Record<string, number> }>;
  difficulties: Record<string, number>;
};

/** The last Math setup, so the sheet opens where the student left it. */
const MATH_CONFIG_KEY = "mathPracticeConfig";

const allDifficulties = ["Easy", "Medium", "Hard"];

const DIFFICULTY_COLORS: Record<string, string> = {
  Easy: HUES.green.c,
  Medium: HUES.yellow.c,
  Hard: HUES.orange.c,
};
const DOMAIN_HUE: Record<string, Hue> = {
  Algebra: "blue",
  "Advanced Math": "purple",
  "Problem-Solving and Data Analysis": "pink",
  "Geometry and Trigonometry": "teal",
};

/** Domains follow skills: a domain is selected while any of its skills is. */
const domainsFor = (skills: string[]) =>
  mathDomains.filter((d) =>
    (mathDomainSkills[d] ?? []).some((s) => skills.includes(s)),
  );

export function MathPracticeConfigPopup({
  isOpen,
  onClose,
  onStartPractice,
}: MathPracticeConfigPopupProps) {
  const [selectedDifficulties, setSelectedDifficulties] = useState<string[]>(
    [],
  );
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [filteredCount, setFilteredCount] = useState<number>(0);
  const [isLoadingCount, setIsLoadingCount] = useState<boolean>(true);
  const [countIsStale, setCountIsStale] = useState<boolean>(false);
  const [isStartingPractice, setIsStartingPractice] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [breakdown, setBreakdown] = useState<Breakdown | null>(null);

  const selectedDomains = useMemo(
    () => domainsFor(selectedSkills),
    [selectedSkills],
  );
  const abortRef = useRef<AbortController | null>(null);
  const titleId = useId();

  const setDefaults = useCallback(() => {
    setSelectedDifficulties(allDifficulties);
    setSelectedSkills(mathAllSkills);
  }, []);

  // Restore the last setup, or start with everything selected.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(MATH_CONFIG_KEY);
      if (!saved) return setDefaults();
      const parsed: unknown = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
        return setDefaults();
      const config = parsed as Record<string, unknown>;
      const difficulties = Array.isArray(config.difficulties)
        ? config.difficulties.filter(
            (d): d is string =>
              typeof d === "string" && allDifficulties.includes(d),
          )
        : [];
      const skills = Array.isArray(config.skills)
        ? config.skills.filter(
            (s): s is string =>
              typeof s === "string" && mathAllSkills.includes(s),
          )
        : [];
      setSelectedDifficulties(difficulties.length ? difficulties : allDifficulties);
      setSelectedSkills(skills.length ? skills : mathAllSkills);
    } catch (error) {
      console.error("Error restoring Math practice configuration:", error);
      setDefaults();
    }
  }, [setDefaults]);

  // Per-skill counts for the chips (one light request, once).
  useEffect(() => {
    if (!isOpen || breakdown) return;
    let off = false;
    fetch("/api/questions?breakdown=true&test=Math")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => !off && j?.domains && setBreakdown(j))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [isOpen, breakdown]);

  // A fresh open is never "starting".
  useEffect(() => {
    if (isOpen) setIsStartingPractice(false);
  }, [isOpen]);

  const nothingPicked =
    selectedDifficulties.length === 0 || selectedSkills.length === 0;

  // Debounced count of matching questions.
  useEffect(() => {
    if (!isOpen) return;
    if (nothingPicked) {
      setFilteredCount(0);
      setIsLoadingCount(false);
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoadingCount(true);

    const timer = setTimeout(async () => {
      try {
        setCountIsStale(false);
        const params = new URLSearchParams();
        params.set("test", "Math");
        params.set("difficulty", selectedDifficulties.join(","));
        params.set("domain", selectedDomains.join(","));
        // Math skill names contain commas, so each one goes on its own.
        selectedSkills.forEach((skill) => params.append("skill[]", skill));
        const response = await fetch(
          `/api/question-stats?${params.toString()}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("Failed to load question stats");
        const data = await response.json();
        const count = data.count ?? data.total;
        if (typeof count !== "number" || count < 0)
          throw new Error("Math question count response is invalid");
        setFilteredCount(count);
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        console.error("Error fetching filtered count:", error);
        setCountIsStale(true);
        setFilteredCount(breakdown?.total ?? 0);
      } finally {
        if (!controller.signal.aborted) setIsLoadingCount(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [
    selectedDifficulties,
    selectedDomains,
    selectedSkills,
    isOpen,
    nothingPicked,
    breakdown?.total,
  ]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const toggleDomain = (domain: string) => {
    const list = mathDomainSkills[domain] ?? [];
    const all = list.every((s) => selectedSkills.includes(s));
    setSelectedSkills((prev) =>
      all
        ? prev.filter((s) => !list.includes(s))
        : Array.from(new Set([...prev, ...list])),
    );
  };

  const handleStartPractice = () => {
    if (isStartingPractice) return;
    setIsStartingPractice(true);
    const config: MathPracticeConfig = {
      difficulties: selectedDifficulties,
      domains: selectedDomains,
      skills: selectedSkills,
      statusFilter: "all",
      attemptFilter: "all",
    };
    try {
      localStorage.setItem(MATH_CONFIG_KEY, JSON.stringify(config));
    } catch {}
    onStartPractice(config);
  };

  const isDefault =
    selectedDifficulties.length === allDifficulties.length &&
    selectedSkills.length === mathAllSkills.length;

  // Don't make people wait on the count: only block when we know nothing matches.
  const canStart =
    !isStartingPractice &&
    !nothingPicked &&
    (isLoadingCount || filteredCount > 0);
  const hint = nothingPicked
    ? selectedDifficulties.length === 0
      ? "Pick at least one difficulty."
      : "Pick at least one skill."
    : !isLoadingCount && filteredCount === 0
      ? "Nothing matches. Try loosening a filter."
      : countIsStale
        ? "Couldn’t refresh the count. This is an estimate."
        : null;

  return (
    <ConfigSheet
      isOpen={isOpen}
      onClose={onClose}
      eyebrow="Math"
      eyebrowColor={HUES.blue.c}
      title="Set up your practice"
      footer={
        <SheetFooter
          value={filteredCount.toLocaleString()}
          unit={`question${filteredCount === 1 ? "" : "s"}`}
          dim={filteredCount === 0 || nothingPicked}
          loading={isLoadingCount}
          hint={hint}
          isDefault={isDefault}
          onReset={setDefaults}
          starting={isStartingPractice}
          canStart={canStart}
          onStart={handleStartPractice}
        />
      }
    >
      {/* Difficulty */}
      <Section title="Difficulty" note={`${selectedDifficulties.length} of 3`}>
        <DifficultyPicker
          value={selectedDifficulties}
          onChange={setSelectedDifficulties}
          counts={breakdown?.difficulties}
          hues={DIFFICULTY_COLORS}
        />
      </Section>

      {/* Skills by domain */}
      <Section
        title="Skills"
        note={`${selectedSkills.length} of ${mathAllSkills.length}`}
        action={
          <span className="flex gap-1">
            <TextBtn
              onClick={() => setSelectedSkills(mathAllSkills)}
              disabled={selectedSkills.length === mathAllSkills.length}
            >
              All
            </TextBtn>
            <TextBtn
              onClick={() => setSelectedSkills([])}
              disabled={selectedSkills.length === 0}
            >
              None
            </TextBtn>
          </span>
        }
      >
        <div className="overflow-hidden rounded-2xl bg-[var(--mp-panel)]">
          {mathDomains.map((domain, i) => {
            const list = mathDomainSkills[domain] ?? [];
            const picked = list.filter((s) =>
              selectedSkills.includes(s),
            ).length;
            const state =
              picked === 0 ? false : picked === list.length ? true : "mixed";
            const open = expanded.includes(domain);
            const h = HUES[DOMAIN_HUE[domain] ?? "blue"];
            const total = breakdown?.domains[domain]?.total;
            const panelId = `${titleId}-${i}`;
            return (
              <div
                key={domain}
                className={i ? "border-t border-black/[0.05]" : ""}
              >
                <div className="flex items-center gap-1 pr-2">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={state}
                    onClick={() => toggleDomain(domain)}
                    className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4 text-left outline-none focus-visible:bg-white/70"
                  >
                    <Box state={state} color={h.c} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-[var(--mp-ink)]">
                        {domain}
                      </span>
                      <span className="block text-[12.5px] text-[var(--mp-muted)]">
                        {picked} of {list.length} skills
                        {total != null &&
                          ` · ${total.toLocaleString()} questions`}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpanded((e) => toggleValue(e, domain))}
                    aria-expanded={open}
                    aria-controls={panelId}
                    aria-label={`${open ? "Hide" : "Choose"} ${domain} skills`}
                    className="grid size-9 shrink-0 place-items-center rounded-full text-[var(--mp-muted)] outline-none transition-colors hover:bg-white/70 hover:text-[var(--mp-ink)] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
                  >
                    <motion.span
                      animate={{ rotate: open ? 180 : 0 }}
                      transition={{ type: "spring", bounce: 0, duration: 0.3 }}
                    >
                      <ChevronDown className="size-[18px]" />
                    </motion.span>
                  </button>
                </div>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      id={panelId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ type: "spring", bounce: 0, duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="flex flex-wrap gap-2 px-4 pb-4 pl-[3.25rem]">
                        {list.map((skill) => {
                          const on = selectedSkills.includes(skill);
                          const n = breakdown?.domains[domain]?.skills[skill];
                          return (
                            <button
                              key={skill}
                              type="button"
                              role="checkbox"
                              aria-checked={on}
                              onClick={() =>
                                setSelectedSkills((p) => toggleValue(p, skill))
                              }
                              className={`mp-press flex min-h-9 max-w-full items-center gap-1.5 rounded-full px-3.5 py-1.5 text-left text-[13.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] ${
                                on
                                  ? "bg-[var(--mp-ink)] text-white"
                                  : "bg-white text-[var(--mp-muted)] shadow-[0_0_0_1px_var(--mp-line)]"
                              }`}
                            >
                              {on && (
                                <Check
                                  className="size-3.5 shrink-0"
                                  strokeWidth={3}
                                />
                              )}
                              <span className="min-w-0">{skill}</span>
                              {n != null && (
                                <span
                                  className={`tabular-nums ${on ? "text-white/60" : "text-[var(--mp-faint)]"}`}
                                >
                                  {n}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </Section>
    </ConfigSheet>
  );
}
