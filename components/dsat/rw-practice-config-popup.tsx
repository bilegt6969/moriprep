"use client";

import {
  Box,
  ConfigSheet,
  DifficultyPicker,
  Section,
  Seg,
  SheetFooter,
  TextBtn,
  toggleValue,
} from "@/components/dsat/config-sheet";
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
import { allSkills, domainSkills, domains } from "@/lib/dsat/domain-skills";
import { useAuthUid } from "@/hooks/use-auth-uid";
import { PRACTICE_CONFIG_KEY } from "@/lib/dsat/practice-session";

interface RWPracticeConfigPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onStartPractice: (config: RWPracticeConfig) => void;
}

interface RWPracticeConfig {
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

const allDifficulties = ["Easy", "Medium", "Hard"];
const DEFAULT_TOTAL_QUESTIONS = 1845;

const DIFFICULTY_COLORS: Record<string, string> = {
  Easy: HUES.green.c,
  Medium: HUES.yellow.c,
  Hard: HUES.orange.c,
};
const DOMAIN_HUE: Record<string, Hue> = {
  "Information and Ideas": "blue",
  "Craft and Structure": "purple",
  "Expression of Ideas": "pink",
  "Standard English Convention": "teal",
};
const displayDomain = (d: string) =>
  d === "Standard English Convention" ? "Standard English Conventions" : d;

const STATUS_OPTIONS = [
  { value: "all", label: "Any result" },
  { value: "correct", label: "Got right" },
  { value: "incorrect", label: "Got wrong" },
];
const ATTEMPT_OPTIONS = [
  { value: "all", label: "All" },
  { value: "not-tried", label: "New only" },
  { value: "tried", label: "Seen before" },
];

/** Domains follow skills: a domain is selected while any of its skills is. */
const domainsFor = (skills: string[]) =>
  domains.filter((d) =>
    (domainSkills[d] ?? []).some((s) => skills.includes(s)),
  );

export function RWPracticeConfigPopup({
  isOpen,
  onClose,
  onStartPractice,
}: RWPracticeConfigPopupProps) {
  const [selectedDifficulties, setSelectedDifficulties] = useState<string[]>(
    [],
  );
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const { uid } = useAuthUid();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [attemptFilter, setAttemptFilter] = useState<string>("all");
  const [filteredCount, setFilteredCount] = useState<number>(0);
  const [isLoadingCount, setIsLoadingCount] = useState<boolean>(true);
  const [countIsStale, setCountIsStale] = useState<boolean>(false);
  const [isStartingPractice, setIsStartingPractice] = useState<boolean>(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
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
    setSelectedSkills(allSkills);
    setStatusFilter("all");
    setAttemptFilter("all");
  }, []);

  // Restore the last setup, or start with everything selected.
  useEffect(() => {
    try {
      const savedConfig = localStorage.getItem(PRACTICE_CONFIG_KEY);
      if (!savedConfig) return setDefaults();
      const parsed: unknown = JSON.parse(savedConfig);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
        return setDefaults();

      const config = parsed as Record<string, unknown>;
      const savedDomains = Array.isArray(config.domains)
        ? config.domains
            .filter((d): d is string => typeof d === "string")
            .map((d) =>
              d === "Standard English Conventions"
                ? "Standard English Convention"
                : d,
            )
            .filter((d) => domains.includes(d))
        : domains;
      const savedDifficulties = Array.isArray(config.difficulties)
        ? config.difficulties.filter(
            (d): d is string =>
              typeof d === "string" && allDifficulties.includes(d),
          )
        : allDifficulties;
      const savedSkills = Array.isArray(config.skills)
        ? config.skills.filter(
            (s): s is string => typeof s === "string" && allSkills.includes(s),
          )
        : savedDomains.flatMap((d) => domainSkills[d] ?? []);

      setSelectedDifficulties(
        savedDifficulties.length ? savedDifficulties : allDifficulties,
      );
      setSelectedSkills(savedSkills.length ? savedSkills : allSkills);
      setStatusFilter(
        config.statusFilter === "correct" || config.statusFilter === "incorrect"
          ? config.statusFilter
          : "all",
      );
      setAttemptFilter(
        config.attemptFilter === "not-tried" || config.attemptFilter === "tried"
          ? config.attemptFilter
          : "all",
      );
    } catch (error) {
      console.error("Error restoring practice configuration:", error);
      setDefaults();
    }
  }, [setDefaults]);

  // Per-skill counts for the chips (one light request, once).
  useEffect(() => {
    if (!isOpen || breakdown) return;
    let off = false;
    fetch("/api/questions?breakdown=true")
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
        setNeedsSignIn(false);
        const buildParams = (userId?: string) => {
          const params = new URLSearchParams();
          params.set("test", "Reading and Writing");
          params.set("difficulty", selectedDifficulties.join(","));
          params.set("domain", selectedDomains.join(","));
          params.set("skill", selectedSkills.join(","));
          if (userId) params.set("userId", userId);
          if (statusFilter !== "all") params.set("statusFilter", statusFilter);
          if (attemptFilter !== "all")
            params.set("attemptFilter", attemptFilter);
          return params;
        };

        const needsUserStats =
          statusFilter !== "all" || attemptFilter !== "all";

        if (needsUserStats) {
          const { auth } = await import("@/lib/firebase");
          const userId = auth?.currentUser?.uid;
          const token = userId ? await auth?.currentUser?.getIdToken() : null;
          if (!userId || !token) {
            setNeedsSignIn(true);
            setFilteredCount(0);
            return;
          }
          const needsGlobalTotal = attemptFilter === "not-tried";
          const [userResponse, globalResponse] = await Promise.all([
            fetch(`/api/question-stats?${buildParams(userId).toString()}`, {
              signal: controller.signal,
              headers: { Authorization: `Bearer ${token}` },
            }),
            needsGlobalTotal
              ? fetch(`/api/question-stats?${buildParams().toString()}`, {
                  signal: controller.signal,
                })
              : Promise.resolve(null),
          ]);
          if (userResponse.status === 401 || userResponse.status === 403) {
            setNeedsSignIn(true);
            setFilteredCount(0);
            return;
          }
          if (!userResponse.ok)
            throw new Error("Failed to load question stats");
          const userData = await userResponse.json();
          let count = userData.answered || 0;
          if (attemptFilter === "not-tried") {
            const globalData =
              globalResponse && globalResponse.ok
                ? await globalResponse.json()
                : {};
            const totalAvailable =
              globalData.count ?? globalData.total ?? DEFAULT_TOTAL_QUESTIONS;
            setFilteredCount(Math.max(0, totalAvailable - count));
          } else {
            if (statusFilter === "correct") count = userData.correct || 0;
            else if (statusFilter === "incorrect")
              count = userData.incorrect || 0;
            setFilteredCount(Math.max(0, count));
          }
        } else {
          const response = await fetch(
            `/api/question-stats?${buildParams().toString()}`,
            {
              signal: controller.signal,
            },
          );
          if (!response.ok) throw new Error("Failed to load question stats");
          const data = await response.json();
          setFilteredCount(data.count ?? data.total ?? DEFAULT_TOTAL_QUESTIONS);
        }
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        console.error("Error fetching filtered count:", error);
        setCountIsStale(true);
        setFilteredCount(DEFAULT_TOTAL_QUESTIONS);
      } finally {
        if (!controller.signal.aborted) setIsLoadingCount(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [
    selectedDifficulties,
    selectedDomains,
    selectedSkills,
    statusFilter,
    attemptFilter,
    isOpen,
    nothingPicked,
  ]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const toggleDomain = (domain: string) => {
    const list = domainSkills[domain] ?? [];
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
    onStartPractice({
      difficulties: selectedDifficulties,
      domains: selectedDomains,
      skills: selectedSkills,
      statusFilter,
      attemptFilter,
    });
  };

  const isDefault =
    selectedDifficulties.length === allDifficulties.length &&
    selectedSkills.length === allSkills.length &&
    statusFilter === "all" &&
    attemptFilter === "all";

  // Don't make people wait on the count: only block when we know nothing matches.
  const canStart =
    !isStartingPractice &&
    !nothingPicked &&
    !needsSignIn &&
    (isLoadingCount || filteredCount > 0);
  const hint = nothingPicked
    ? selectedDifficulties.length === 0
      ? "Pick at least one difficulty."
      : "Pick at least one skill."
    : needsSignIn
      ? "Sign in to filter by your history."
      : !isLoadingCount && filteredCount === 0
        ? "Nothing matches. Try loosening a filter."
        : countIsStale
          ? "Couldn’t refresh the count. This is an estimate."
          : null;

  return (
    <ConfigSheet
      isOpen={isOpen}
      onClose={onClose}
      eyebrow="Reading & Writing"
      eyebrowColor={HUES.green.c}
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
        note={`${selectedSkills.length} of ${allSkills.length}`}
        action={
          <span className="flex gap-1">
            <TextBtn
              onClick={() => setSelectedSkills(allSkills)}
              disabled={selectedSkills.length === allSkills.length}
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
          {domains.map((domain, i) => {
            const list = domainSkills[domain] ?? [];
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
                        {displayDomain(domain)}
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
                    aria-label={`${open ? "Hide" : "Choose"} ${displayDomain(domain)} skills`}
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
                              className={`mp-press flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-left text-[13.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] ${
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
                              {skill}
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

      {/* History filters */}
      <Section title="From your history" note={uid ? undefined : "Needs sign-in"}>
        <div className="space-y-3">
          <Seg
            label="Result"
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
          />
          <Seg
            label="Attempted"
            value={attemptFilter}
            onChange={setAttemptFilter}
            options={ATTEMPT_OPTIONS}
          />
        </div>
      </Section>
    </ConfigSheet>
  );
}
