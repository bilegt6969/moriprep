"use client";

import { rangeLabel } from "@/lib/ielts/structure";
import type {
  IeltsOption,
  IeltsResponses,
  QuestionGroup,
  QuestionResult,
} from "@/types/ielts";
import { Check, X } from "lucide-react";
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
      className={`grid h-7 min-w-7 shrink-0 place-items-center rounded-lg px-1.5 text-[13px] font-semibold tabular-nums ${tone}`}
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
    <div id={`q-${n}`} className="flex scroll-mt-28 gap-3">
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
}: {
  name: string;
  options: IeltsOption[];
  value?: string;
  onChange: (key: string) => void;
  disabled: boolean;
  type?: "radio" | "checkbox";
  isChecked?: (key: string) => boolean;
  showKey?: boolean;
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
            className={`flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 text-[15px] leading-snug ring-1 transition-[background-color,box-shadow] duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--mp-blue)] ${
              checked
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
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-[12px] font-semibold transition-colors ${
                  checked
                    ? "bg-[var(--mp-ink)] text-white"
                    : "bg-[var(--mp-panel)] text-[var(--mp-ink-2)]"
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
      {title && <p className="mb-2 text-[13px] font-semibold">{title}</p>}
      <dl className="grid gap-1.5 text-[14px]">
        {options.map((o) => (
          <div key={o.key} className="flex gap-3">
            <dt className="w-8 shrink-0 font-semibold tabular-nums text-[var(--mp-ink-2)]">
              {o.key}
            </dt>
            <dd className="min-w-0">{o.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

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
          <dl className="mt-3 grid gap-1 text-[13px] text-[var(--mp-muted)]">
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
                    return (
                      <label
                        key={c.key}
                        className={`mp-press inline-flex h-9 cursor-pointer items-center rounded-full px-3.5 text-[13px] font-semibold ring-1 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--mp-blue)] ${
                          on
                            ? "bg-[var(--mp-ink)] text-white ring-[var(--mp-ink)]"
                            : "text-[var(--mp-ink-2)] ring-[var(--mp-line)] [@media(hover:hover)]:hover:bg-[var(--mp-panel)]"
                        }`}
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
    case "matching-headings":
      body = (
        <>
          <OptionsBox
            title={group.optionsTitle}
            options={group.options ?? []}
          />
          <div className="mt-5 space-y-4">
            {group.questions.map((q) => (
              <QuestionRow key={q.n} n={q.n} result={res(q.n)}>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <p className="text-[15px] leading-relaxed">{q.prompt}</p>
                  <select
                    value={value(q.n)}
                    disabled={locked}
                    aria-label={`Question ${q.n}`}
                    onChange={(e) => set(q.n, e.target.value)}
                    className="h-9 min-w-[6.5rem] rounded-lg bg-white px-2.5 text-[14px] font-semibold ring-1 ring-[var(--mp-line)] focus:outline-none focus:ring-2 focus:ring-[var(--mp-blue)] disabled:opacity-100"
                  >
                    <option value="">Choose</option>
                    {(group.options ?? []).map((o) => (
                      <option key={o.key} value={o.key}>
                        {o.key}
                      </option>
                    ))}
                  </select>
                </div>
                <Verdict result={res(q.n)} />
              </QuestionRow>
            ))}
          </div>
        </>
      );
      break;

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
          <div className="mt-4 rounded-2xl px-4 py-4 ring-1 ring-[var(--mp-line)] md:px-5">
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
    <section aria-labelledby={`${group.id}-title`} className="py-7 first:pt-0">
      <h3
        id={`${group.id}-title`}
        className="text-[15px] font-semibold tracking-[-0.01em]"
      >
        {rangeLabel(group)}
      </h3>
      <p className="mt-1 text-[14px] leading-relaxed text-[var(--mp-ink-2)]">
        <Inline text={group.instructions} />
      </p>
      {body}
    </section>
  );
}
