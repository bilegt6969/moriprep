import type { Block, IeltsTest, QuestionGroup } from "@/types/ielts";
import { IELTS_MODULES } from "@/types/ielts";
import {
  acceptableAnswers,
  exceedsWordLimit,
  stripKeyNotes,
} from "./answer-match";
import { blanksIn } from "./structure";

const TFNG = new Set(["TRUE", "FALSE", "NOT GIVEN"]);
const YNNG = new Set(["YES", "NO", "NOT GIVEN"]);

/** Assets must be ours and served from /public: no hotlinking. */
const isOwnAsset = (src: string) =>
  src.startsWith("/") && !src.startsWith("//");

function blockTexts(block: Block): string[] {
  switch (block.type) {
    case "heading":
    case "paragraph":
      return [block.text];
    case "list":
      return block.items;
    case "table":
      return [...(block.head ?? []), ...block.rows.flat(), block.caption ?? ""];
    case "image":
      return [block.caption ?? ""];
  }
}

function checkBlocks(blocks: Block[], where: string, errors: string[]) {
  for (const b of blocks) {
    if (b.type === "image" && !isOwnAsset(b.src)) {
      errors.push(`${where}: image "${b.src}" must be a /public asset we own`);
    }
    if (b.type === "image" && !b.alt.trim())
      errors.push(`${where}: image needs alt text`);
  }
}

function checkOptions(group: QuestionGroup, where: string, errors: string[]) {
  const keys = (group.options ?? []).map((o) => o.key);
  if (new Set(keys).size !== keys.length)
    errors.push(`${where}: duplicate option keys`);
}

/**
 * Everything the type system can't check: contiguous numbering, a key for
 * every question that its options or word limit allow, blanks that line up
 * with questions, and the content policy (own assets, declared source).
 * Returns a list of problems; empty means valid.
 */
export function validateTest(test: IeltsTest): string[] {
  const errors: string[] = [];
  const at = (s: string) => `${test.id || "<no id>"} ${s}`.trim();

  if (!/^[a-z0-9-]+$/.test(test.id))
    errors.push(at("id must be lower-case letters, digits and dashes"));
  if (!IELTS_MODULES.includes(test.module))
    errors.push(at(`unknown module "${test.module}"`));
  if (!Number.isInteger(test.volume) || test.volume < 1)
    errors.push(at("volume must be a positive integer"));
  if (!Number.isInteger(test.testNo) || test.testNo < 1)
    errors.push(at("testNo must be a positive integer"));
  if (!(test.durationMin > 0)) errors.push(at("durationMin must be positive"));
  if (test.source?.kind === "licensed" && !test.source.attribution?.trim()) {
    errors.push(
      at("licensed content must name its licence in source.attribution"),
    );
  } else if (
    test.source?.kind !== "original" &&
    test.source?.kind !== "licensed"
  ) {
    errors.push(at('source.kind must be "original" or "licensed"'));
  }
  if (!test.sections.length) errors.push(at("has no sections"));

  const sectionIds = new Set<string>();
  const groupIds = new Set<string>();
  const numbers: number[] = [];

  for (const section of test.sections) {
    const where = at(`section ${section.id}`);
    if (sectionIds.has(section.id))
      errors.push(`${where}: duplicate section id`);
    sectionIds.add(section.id);

    if (section.body) {
      checkBlocks(section.body, where, errors);
      if (
        section.body.some((b) =>
          blockTexts(b).some((t) => blanksIn(t).length > 0),
        )
      ) {
        errors.push(
          `${where}: answer blanks belong in question templates, not the passage`,
        );
      }
    }

    if (test.module === "writing") {
      if (!section.task) errors.push(`${where}: writing sections need a task`);
      if (section.groups.length)
        errors.push(`${where}: writing sections have no questions`);
      if (section.task) checkBlocks(section.task.prompt, where, errors);
      continue;
    }

    if (section.task) errors.push(`${where}: only writing sections have tasks`);
    if (test.module === "reading" && !section.body?.length)
      errors.push(`${where}: reading sections need a passage`);
    if (test.module === "listening") {
      const a = section.audio;
      if (!a?.src && !a?.script?.length)
        errors.push(`${where}: listening sections need audio src or a script`);
      if (a?.src && !isOwnAsset(a.src))
        errors.push(
          `${where}: audio "${a.src}" must be a /public asset we own`,
        );
    }
    if (!section.groups.length) errors.push(`${where}: has no question groups`);

    for (const group of section.groups) {
      const gw = at(`group ${group.id}`);
      if (groupIds.has(group.id)) errors.push(`${gw}: duplicate group id`);
      groupIds.add(group.id);
      if (!group.questions.length) errors.push(`${gw}: has no questions`);
      if (!group.instructions.trim()) errors.push(`${gw}: needs instructions`);
      checkOptions(group, gw, errors);
      if (group.template) checkBlocks(group.template.blocks, gw, errors);

      const optionKeys = new Set(
        (group.options ?? []).map((o) => o.key.toUpperCase()),
      );
      const templateBlanks = group.template
        ? group.template.blocks.flatMap((b) => blockTexts(b).flatMap(blanksIn))
        : [];

      if (group.type === "mcq-multi") {
        if (!group.stem?.trim()) errors.push(`${gw}: mcq-multi needs a stem`);
        if ((group.options?.length ?? 0) <= group.questions.length) {
          errors.push(`${gw}: needs more options than letters to choose`);
        }
        const letters = group.questions.map((q) =>
          stripKeyNotes(test.answers[q.n] ?? "").toUpperCase(),
        );
        if (new Set(letters).size !== letters.length)
          errors.push(`${gw}: answer letters must all differ`);
      }

      for (const q of group.questions) {
        numbers.push(q.n);
        const qw = at(`question ${q.n}`);
        const rawKey = test.answers[q.n];
        if (typeof rawKey !== "string" || !stripKeyNotes(rawKey)) {
          errors.push(`${qw}: missing answer key`);
          continue;
        }
        const key = stripKeyNotes(rawKey).toUpperCase();

        switch (group.type) {
          case "tfng":
          case "ynng": {
            const allowed = group.type === "tfng" ? TFNG : YNNG;
            if (!allowed.has(key))
              errors.push(
                `${qw}: key "${rawKey}" must be one of ${[...allowed].join(", ")}`,
              );
            if (!q.prompt?.trim()) errors.push(`${qw}: needs a statement`);
            break;
          }
          case "mcq-single": {
            const keys = new Set(
              (q.options ?? []).map((o) => o.key.toUpperCase()),
            );
            if (keys.size < 2) errors.push(`${qw}: needs at least two options`);
            if (!keys.has(key))
              errors.push(`${qw}: key "${rawKey}" is not one of its options`);
            if (!q.prompt?.trim()) errors.push(`${qw}: needs a question`);
            break;
          }
          case "mcq-multi":
          case "matching":
          case "matching-headings":
            if (!optionKeys.has(key))
              errors.push(
                `${qw}: key "${rawKey}" is not in the group's options`,
              );
            if (group.type !== "mcq-multi" && !q.prompt?.trim())
              errors.push(`${qw}: needs a prompt`);
            break;
          case "completion":
          case "short-answer": {
            if (!group.wordLimit) {
              errors.push(`${gw}: typed answers need a wordLimit`);
              break;
            }
            for (const form of acceptableAnswers(rawKey)) {
              if (exceedsWordLimit(form, group.wordLimit)) {
                errors.push(
                  `${qw}: accepted answer "${form}" breaks the group's word limit`,
                );
              }
            }
            if (group.type === "short-answer") {
              if (!q.prompt?.trim()) errors.push(`${qw}: needs a question`);
              if (q.prompt && blanksIn(q.prompt).length)
                errors.push(`${qw}: short answers have no blanks`);
            } else if (group.template) {
              const count = templateBlanks.filter((b) => b === q.n).length;
              if (count !== 1)
                errors.push(
                  `${qw}: template must contain {{${q.n}}} exactly once (found ${count})`,
                );
            } else {
              const own = blanksIn(q.prompt ?? "");
              if (own.length !== 1 || own[0] !== q.n)
                errors.push(`${qw}: prompt must contain {{${q.n}}} once`);
            }
            break;
          }
        }
      }

      if (group.template) {
        const mine = new Set(group.questions.map((q) => q.n));
        for (const b of templateBlanks) {
          if (!mine.has(b))
            errors.push(
              `${gw}: template blank {{${b}}} is not a question in this group`,
            );
        }
      }
    }
  }

  if (test.module === "writing") {
    if (Object.keys(test.answers).length)
      errors.push(at("writing tests have no answer keys"));
    return errors;
  }

  const firstOff = numbers.findIndex((n, i) => n !== i + 1);
  if (firstOff >= 0) {
    errors.push(
      at(
        `questions must run 1, 2, 3... in order; position ${firstOff + 1} is ${numbers[firstOff]}`,
      ),
    );
  }
  for (const k of Object.keys(test.answers)) {
    const n = Number(k);
    if (!numbers.includes(n))
      errors.push(at(`answer key ${k} has no question`));
  }
  return [...new Set(errors)];
}
