"use client";

import { rangeLabel } from "@/lib/ielts/structure";
import type {
  IeltsOption,
  IeltsResponses,
  QuestionGroup,
  QuestionResult,
} from "@/types/ielts";
import { Check, ChevronDown, X } from "lucide-react";
import type { ReactNode } from "react";
import { Blocks, Inline } from "./rich-text";

export interface GroupProps {
  group: QuestionGroup;
  responses: IeltsResponses;
  setAnswers: (entries: IeltsResponses) => void;
  /** Marking results once the paper is submitted; inputs lock. */
  review: Record<string, QuestionResult> | null;
  /** Lock inputs without showing results (e.g. while the session loads). */
  disabled?: boolean;
}

const TFNG_HELP: Record<string, [string, string][]> = {
  tfng: [
    ["TRUE", "if the statement agrees with the information"],
    ["FALSE", "if the statement contradicts the information"],
    ["NOT GIVEN", "if there is no information on this"],
  ],
  ynng: [
    ["YES", "if the statement agrees with the claims of the writer"],
    ["NO", "if the statement contradicts the claims of the writer"],
    [
      "NOT GIVEN",
      "if it is impossible to say what the writer thinks about this",
    ],
  ],
};

/* -------------------------------------------------------------------------- */

function Num({ n, result }: { n: number; result?: QuestionResult }) {
  const tone = !result
    ? "bg-[var(--mp-panel)] text-[var(--mp-ink-2)]"
    : result.correct
      ? "bg-[var(--mp-green-t)] text-[#17864b]"
      : "bg-[#fdecec] text-[#c02626]";
  return (
    <span
      className={`grid h-7 min-w-7 shrink-0 place-items-center rounded-full px-1.5 text-[12px] font-semibold tabular-nums ${tone}`}
    >
      {n}
    </span>
  );
}

/** "✓" or "✗ Answer: B" under a reviewed question. */
function Verdict({ result }: { result?: QuestionResult }) {
  if (!result) return null;
  if (result.correct) {
    return (
      <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#17864b]">
        <Check className="h-3.5 w-3.5" strokeWidth={2.6} /> Correct
      </p>
    );
  }
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[13px] text-[var(--mp-muted)]">
      <X className="h-3.5 w-3.5 text-[#c02626]" strokeWidth={2.6} />
      <span className="font-medium text-[#c02626]">
        {result.overLimit
          ? "Over the word limit."
          : result.given
            ? "Incorrect."
            : "Not answered."}
      </span>
      Answer:{" "}
      <span className="font-semibold text-[var(--mp-ink)]">
        {result.answer}
      </span>
    </p>
  );
}

function QuestionRow({
  n,
  result,
  children,
}: {
  n: number;
  result?: QuestionResult;
  children: ReactNode;
}) {
  return (
    <div id={`q-${n}`} className="flex scroll-mt-28 gap-2.5 sm:gap-3">
      <Num n={n} result={result} />
      <div className="min-w-0 flex-1 pt-[3px]">{children}</div>
    </div>
  );
}

function ChoiceList({
  name,
  options,
  value,
  onChange,
  disabled,
  type = "radio",
  isChecked,
  showKey = true,
  result,
}: {
  name: string;
  options: IeltsOption[];
  value?: string;
  onChange: (key: string) => void;
  disabled: boolean;
  type?: "radio" | "checkbox";
  isChecked?: (key: string) => boolean;
  showKey?: boolean;
  result?: QuestionResult;
}) {
  return (
    <div
      className="mt-3 grid gap-1.5"
      role={type === "radio" ? "radiogroup" : "group"}
    >
      {options.map((o) => {
        const checked = isChecked ? isChecked(o.key) : value === o.key;
        return (
          <label
            key={o.key}
            className={`mp-press flex cursor-pointer items-start gap-3 rounded-2xl px-3 py-2.5 text-[15px] leading-snug ring-1 transition-[background-color,box-shadow] duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--mp-blue)] ${
              result
                ? (reviewTone(o.key, checked, result) ?? "").includes("17864b")
                  ? "bg-[var(--mp-green-t)] ring-[#17864b]/40"
                  : checked
                    ? "bg-[#fdecec] ring-[#c02626]/40"
                    : "ring-[var(--mp-line)] opacity-70"
                : checked
                  ? "bg-[var(--mp-panel)] ring-[var(--mp-ink)]"
                  : "ring-[var(--mp-line)] [@media(hover:hover)]:hover:bg-[var(--mp-panel)]"
            } ${disabled ? "cursor-default" : ""}`}
          >
            <input
              type={type}
              name={name}
              className="sr-only"
              checked={checked}
              disabled={disabled}
              onChange={() => onChange(o.key)}
            />
            {showKey && (
              <span
                aria-hidden="true"
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-semibold transition-colors ${
                  reviewTone(o.key, checked, result) ??
                  (checked
                    ? "bg-[var(--mp-ink)] text-white"
                    : "bg-[var(--mp-panel)] text-[var(--mp-ink-2)]")
                }`}
              >
                {o.key}
              </span>
            )}
            <span className="min-w-0 pt-[2px]">{o.text}</span>
          </label>
        );
      })}
    </div>
  );
}

function OptionsBox({
  title,
  options,
}: {
  title?: string;
  options: IeltsOption[];
}) {
  return (
    <div className="mt-4 rounded-2xl bg-[var(--mp-panel)] px-4 py-3.5">
      {title && (
        <p className="mb-2.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--mp-muted)]">
          {title}
        </p>
      )}
      <dl className="grid gap-2 text-[14px] leading-snug">
        {options.map((o) => (
          <div key={o.key} className="flex gap-3">
            <dt className="w-7 shrink-0 font-semibold tabular-nums text-[var(--mp-ink)]">
              {o.key}
            </dt>
            <dd className="min-w-0">{o.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * After marking: the right key in green, a wrong pick in red, the rest muted.
 * Undefined while the test is still being taken.
 */
function reviewTone(key: string, picked: boolean, result?: QuestionResult) {
  if (!result) return undefined;
  const right = result.answer
    .split(/[^A-Za-z0-9]+/)
    .some((k) => k.toUpperCase() === key.toUpperCase());
  if (right)
    return picked
      ? "bg-[#17864b] text-white ring-[#17864b]"
      : "bg-[var(--mp-green-t)] text-[#17864b] ring-[#17864b]/40";
  if (picked) return "bg-[#c02626] text-white ring-[#c02626]";
  return "bg-white text-[var(--mp-faint)] ring-[var(--mp-line)]";
}

/**
 * One tap per answer: the option keys as a row of chips. Long lists (more
 * than a dozen keys) fall back to a styled select so the row doesn't wrap
 * into a wall.
 */
function KeyPicker({
  n,
  options,
  value,
  onChange,
  disabled,
  result,
}: {
  n: number;
  options: IeltsOption[];
  value: string;
  onChange: (key: string) => void;
  disabled: boolean;
  result?: QuestionResult;
}) {
  if (options.length > 12) {
    return (
      <div className="relative mt-2.5 inline-flex">
        <select
          value={value}
          disabled={disabled}
          aria-label={`Question ${n}`}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 min-w-[7rem] appearance-none rounded-full bg-white pl-3.5 pr-8 text-[14px] font-semibold ring-1 ring-[var(--mp-line)] transition-shadow focus:outline-none focus:ring-2 focus:ring-[var(--mp-blue)] disabled:opacity-100"
        >
          <option value="">Choose</option>
          {options.map((o) => (
            <option key={o.key} value={o.key}>
              {o.key}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mp-muted)]"
        />
      </div>
    );
  }
  return (
    <div
      role="radiogroup"
      aria-label={`Question ${n}`}
      className="mt-2.5 flex flex-wrap gap-1 sm:gap-1.5"
    >
      {options.map((o) => {
        const on = value === o.key;
        const tone = reviewTone(o.key, on, result);
        return (
          <label
            key={o.key}
            title={o.text}
            className={`mp-press grid h-8 min-w-8 cursor-pointer place-items-center rounded-full px-2 text-[13px] sm:h-9 sm:min-w-9 sm:px-2.5 font-semibold tabular-nums ring-1 transition-[background-color,color,box-shadow] duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--mp-blue)] ${
              tone ??
              (on
                ? "bg-[var(--mp-ink)] text-white ring-[var(--mp-ink)]"
                : "bg-white text-[var(--mp-ink-2)] ring-[var(--mp-line)] [@media(hover:hover)]:hover:ring-[rgba(18,18,18,0.18)]")
            } ${disabled ? "cursor-default" : ""}`}
          >
            <input
              type="radio"
              className="sr-only"
              name={`q${n}`}
              checked={on}
              disabled={disabled}
              onChange={() => onChange(o.key)}
            />
            {o.key}
          </label>
        );
      })}
    </div>
  );
}

/** True when the options are just "Paragraph A", "Section B": nothing to read. */
const labelOnly = (options: IeltsOption[]) =>
  options.every((o) => /^(paragraph|section)\s+[a-z]$/i.test(o.text.trim()));

const TYPE_LABEL: Record<QuestionGroup["type"], string> = {
  tfng: "True / False / Not Given",
  ynng: "Yes / No / Not Given",
  "mcq-single": "Multiple choice",
  "mcq-multi": "Multiple choice",
  matching: "Matching",
  "matching-headings": "Matching headings",
  completion: "Completion",
  "short-answer": "Short answer",
};

function TextAnswer({
  n,
  value,
  onChange,
  result,
  inline,
  disabled,
}: {
  n: number;
  value: string;
  onChange: (v: string) => void;
  result?: QuestionResult;
  inline?: boolean;
  disabled?: boolean;
}) {
  if (result) {
    return (
      <span id={inline ? `q-${n}` : undefined} className="inline scroll-mt-28">
        <span
          className={`mx-0.5 inline-flex items-baseline gap-1 rounded-md px-1.5 py-0.5 text-[14px] font-medium ${
            result.correct
              ? "bg-[var(--mp-green-t)] text-[#17864b]"
              : "bg-[#fdecec] text-[#c02626]"
          }`}
        >
          <span className="text-[11px] font-semibold tabular-nums opacity-70">
            {n}
          </span>
          {result.given || "—"}
        </span>
        {!result.correct && (
          <span className="mx-0.5 text-[14px] font-semibold text-[var(--mp-ink)]">
            {result.answer}
          </span>
        )}
      </span>
    );
  }
  return (
    <span
      id={inline ? `q-${n}` : undefined}
      className="mx-0.5 inline-flex scroll-mt-28 items-center align-baseline"
    >
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-label={`Question ${n}`}
        placeholder={String(n)}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={60}
        className="h-8 w-[9.5rem] rounded-lg bg-white px-2.5 text-center text-[15px] font-medium ring-1 ring-[var(--mp-line)] transition-shadow placeholder:font-semibold placeholder:text-[var(--mp-faint)] focus:outline-none focus:ring-2 focus:ring-[var(--mp-blue)]"
      />
    </span>
  );
}

/* -------------------------------------------------------------------------- */

export function QuestionGroupView({
  group,
  responses,
  setAnswers,
  review,
  disabled,
}: GroupProps) {
  const locked = !!review || !!disabled;
  const value = (n: number) => responses[String(n)] ?? "";
  const set = (n: number, v: string) => setAnswers({ [String(n)]: v });
  const res = (n: number) => review?.[String(n)];

  let body: ReactNode = null;

  switch (group.type) {
    case "tfng":
    case "ynng": {
      const choices = TFNG_HELP[group.type].map(([key]) => ({
        key,
        text: key,
      }));
      body = (
        <>
          <dl className="mt-3 grid gap-1 rounded-2xl bg-[var(--mp-panel)] px-4 py-3 text-[13px] text-[var(--mp-muted)]">
            {TFNG_HELP[group.type].map(([k, v]) => (
              <div key={k} className="flex gap-2">
                <dt className="w-[5.5rem] shrink-0 font-semibold text-[var(--mp-ink-2)]">
                  {k}
                </dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 space-y-6">
            {group.questions.map((q) => (
              <QuestionRow key={q.n} n={q.n} result={res(q.n)}>
                <p className="text-[15px] leading-relaxed">{q.prompt}</p>
                <div
                  className="mt-2.5 flex flex-wrap gap-1.5"
                  role="radiogroup"
                  aria-label={`Question ${q.n}`}
                >
                  {choices.map((c) => {
                    const on = value(q.n) === c.key;
                    const r = res(q.n);
                    const tone = r
                      ? r.answer.toUpperCase() === c.key
                        ? on
                          ? "bg-[#17864b] text-white ring-[#17864b]"
                          : "bg-[var(--mp-green-t)] text-[#17864b] ring-[#17864b]/40"
                        : on
                          ? "bg-[#c02626] text-white ring-[#c02626]"
                          : "text-[var(--mp-faint)] ring-[var(--mp-line)]"
                      : on
                        ? "bg-[var(--mp-ink)] text-white ring-[var(--mp-ink)]"
                        : "text-[var(--mp-ink-2)] ring-[var(--mp-line)] [@media(hover:hover)]:hover:bg-[var(--mp-panel)]";
                    return (
                      <label
                        key={c.key}
                        className={`mp-press inline-flex h-9 cursor-pointer items-center rounded-full px-3.5 text-[13px] font-semibold ring-1 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--mp-blue)] ${tone}`}
                      >
                        <input
                          type="radio"
                          className="sr-only"
                          name={`q${q.n}`}
                          checked={on}
                          disabled={locked}
                          onChange={() => set(q.n, c.key)}
                        />
                        {c.key}
                      </label>
                    );
                  })}
                </div>
                <Verdict result={res(q.n)} />
              </QuestionRow>
            ))}
          </div>
        </>
      );
      break;
    }

    case "mcq-single":
      body = (
        <div className="mt-5 space-y-7">
          {group.questions.map((q) => (
            <QuestionRow key={q.n} n={q.n} result={res(q.n)}>
              <p className="text-[15px] font-medium leading-relaxed">
                {q.prompt}
              </p>
              <ChoiceList
                name={`q${q.n}`}
                options={q.options ?? []}
                value={value(q.n)}
                onChange={(k) => set(q.n, k)}
                disabled={locked}
                result={res(q.n)}
              />
              <Verdict result={res(q.n)} />
            </QuestionRow>
          ))}
        </div>
      );
      break;

    case "mcq-multi": {
      const count = group.questions.length;
      const picked = group.questions.map((q) => value(q.n)).filter(Boolean);
      const toggle = (key: string) => {
        const next = picked.includes(key)
          ? picked.filter((k) => k !== key)
          : picked.length < count
            ? [...picked, key]
            : picked;
        const sorted = [...next].sort();
        setAnswers(
          Object.fromEntries(
            group.questions.map((q, i) => [String(q.n), sorted[i] ?? ""]),
          ),
        );
      };
      const first = group.questions[0].n;
      body = (
        <div id={`q-${first}`} className="mt-5 scroll-mt-28">
          <div className="flex gap-3">
            <div className="flex shrink-0 gap-1">
              {group.questions.map((q) => (
                <Num key={q.n} n={q.n} result={res(q.n)} />
              ))}
            </div>
            <p className="min-w-0 pt-[3px] text-[15px] font-medium leading-relaxed">
              {group.stem}
            </p>
          </div>
          <ChoiceList
            name={group.id}
            type="checkbox"
            options={group.options ?? []}
            isChecked={(k) => picked.includes(k)}
            onChange={toggle}
            disabled={locked}
          />
          <p className="mt-2 text-[13px] text-[var(--mp-muted)]">
            {review ? (
              <>
                {group.questions.filter((q) => res(q.n)?.correct).length} of{" "}
                {count} correct. Answer:{" "}
                <span className="font-semibold text-[var(--mp-ink)]">
                  {res(first)?.answer}
                </span>
              </>
            ) : (
              `${picked.length} of ${count} chosen`
            )}
          </p>
          {/* Keep later numbers scrollable from the question navigator. */}
          {group.questions.slice(1).map((q) => (
            <span key={q.n} id={`q-${q.n}`} className="block scroll-mt-28" />
          ))}
        </div>
      );
      break;
    }

    case "matching":
    case "matching-headings": {
      const options = group.options ?? [];
      const plain = labelOnly(options);
      body = (
        <>
          {!plain && (
            <OptionsBox title={group.optionsTitle} options={options} />
          )}
          <div className="mt-5 space-y-5">
            {group.questions.map((q) => (
              <QuestionRow key={q.n} n={q.n} result={res(q.n)}>
                <p className="text-[15px] leading-relaxed">{q.prompt}</p>
                <KeyPicker
                  n={q.n}
                  options={options}
                  value={value(q.n)}
                  onChange={(k) => set(q.n, k)}
                  disabled={locked}
                  result={res(q.n)}
                />
                <Verdict result={res(q.n)} />
              </QuestionRow>
            ))}
          </div>
        </>
      );
      break;
    }

    case "completion": {
      const blank = (n: number) => (
        <TextAnswer
          n={n}
          inline
          value={value(n)}
          onChange={(v) => set(n, v)}
          result={res(n)}
          disabled={locked}
        />
      );
      // Inline blanks have no room for a verdict line, so explain
      // word-limit misses underneath.
      const overLimit = group.questions.filter((q) => res(q.n)?.overLimit);
      const limitNote = overLimit.length > 0 && (
        <p className="mt-3 text-[13px] text-[var(--mp-muted)]">
          <span className="font-medium text-[#c02626]">
            {overLimit.length === 1 ? "Question" : "Questions"}{" "}
            {overLimit.map((q) => q.n).join(", ")}
          </span>{" "}
          went over the word limit, so{" "}
          {overLimit.length === 1 ? "it was" : "they were"} marked wrong even
          though the key word is there.
        </p>
      );
      body = group.template ? (
        <>
          <div className="mt-4 rounded-2xl bg-[var(--mp-panel)] px-4 py-4 md:px-5">
            {group.template.title && (
              <p className="mp-h3 mb-3">{group.template.title}</p>
            )}
            <Blocks
              blocks={group.template.blocks}
              renderBlank={blank}
              className="text-[15px] leading-[2.1]"
            />
          </div>
          {limitNote}
        </>
      ) : (
        <div className="mt-5 space-y-4">
          {group.questions.map((q) => (
            <p key={q.n} className="text-[15px] leading-[2.1]">
              <Inline text={q.prompt ?? ""} renderBlank={blank} />
            </p>
          ))}
          {limitNote}
        </div>
      );
      break;
    }

    case "short-answer":
      body = (
        <div className="mt-5 space-y-5">
          {group.questions.map((q) => (
            <QuestionRow key={q.n} n={q.n} result={res(q.n)}>
              <p className="text-[15px] leading-relaxed">{q.prompt}</p>
              <div className="mt-2">
                <TextAnswer
                  n={q.n}
                  value={value(q.n)}
                  onChange={(v) => set(q.n, v)}
                  result={res(q.n)}
                  disabled={locked}
                />
              </div>
            </QuestionRow>
          ))}
        </div>
      );
      break;
  }

  return (
    <section
      aria-labelledby={`${group.id}-title`}
      className="rounded-[24px] bg-white p-4 shadow-[0_0_0_1px_rgba(18,18,18,0.05),0_1px_2px_rgba(18,18,18,0.04)] sm:p-5 md:p-6"
    >
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h3
          id={`${group.id}-title`}
          className="text-[17px] font-semibold tracking-[-0.02em]"
        >
          {rangeLabel(group)}
        </h3>
        <span className="text-[12px] font-medium text-[var(--mp-muted)]">
          {TYPE_LABEL[group.type]}
        </span>
      </div>
      <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--mp-muted)]">
        <Inline text={group.instructions} />
      </p>
      {body}
    </section>
  );
}
