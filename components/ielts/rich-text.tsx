import type { Block } from "@/types/ielts";
import Image from "next/image";
import { Fragment, type ReactNode } from "react";

type RenderBlank = (n: number) => ReactNode;

const TOKEN_RE = /(\*\*[^*]+\*\*|\{\{\d+\}\})/g;

/** Text with `**bold**` and, when `renderBlank` is given, `{{n}}` answer slots. */
export function Inline({
  text,
  renderBlank,
}: {
  text: string;
  renderBlank?: RenderBlank;
}) {
  return (
    <>
      {text.split(TOKEN_RE).map((part, i) => {
        const blank = /^\{\{(\d+)\}\}$/.exec(part);
        if (blank) {
          const n = Number(blank[1]);
          return (
            <Fragment key={i}>
              {renderBlank ? renderBlank(n) : `(${n}) ________`}
            </Fragment>
          );
        }
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={i} className="font-semibold text-[var(--mp-ink)]">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

export function Blocks({
  blocks,
  renderBlank,
  className = "",
}: {
  blocks: Block[];
  renderBlank?: RenderBlank;
  className?: string;
}) {
  return (
    <div className={`space-y-4 ${className}`}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading":
            return (
              <h3 key={i} className="mp-h3 pt-1">
                <Inline text={block.text} renderBlank={renderBlank} />
              </h3>
            );
          case "paragraph":
            return (
              <p key={i} className="flex gap-3">
                {block.label && (
                  <span
                    className="mt-[3px] grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[var(--mp-panel)] text-[12px] font-semibold tabular-nums text-[var(--mp-ink-2)]"
                    aria-label={`Paragraph ${block.label}`}
                  >
                    {block.label}
                  </span>
                )}
                <span className="min-w-0">
                  <Inline text={block.text} renderBlank={renderBlank} />
                </span>
              </p>
            );
          case "list":
            return (
              <ul key={i} className="space-y-2.5 pl-1">
                {block.items.map((item, j) => (
                  <li key={j} className="flex gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-[11px] h-1 w-1 shrink-0 rounded-full bg-[var(--mp-faint)]"
                    />
                    <span className="min-w-0">
                      <Inline text={item} renderBlank={renderBlank} />
                    </span>
                  </li>
                ))}
              </ul>
            );
          case "table":
            return (
              <div
                key={i}
                className="overflow-x-auto rounded-2xl ring-1 ring-[var(--mp-line)]"
              >
                <table className="w-full border-collapse text-left text-[14px]">
                  {block.caption && (
                    <caption className="px-4 pb-2 pt-3 text-left text-[13px] font-medium text-[var(--mp-muted)]">
                      {block.caption}
                    </caption>
                  )}
                  {block.head && (
                    <thead className="bg-[var(--mp-panel)]">
                      <tr>
                        {block.head.map((h, j) => (
                          <th
                            key={j}
                            scope="col"
                            className="px-4 py-2.5 font-semibold"
                          >
                            <Inline text={h} renderBlank={renderBlank} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r} className="border-t border-[var(--mp-line)]">
                        {row.map((cell, c) => (
                          <td
                            key={c}
                            className="px-4 py-2.5 align-top tabular-nums"
                          >
                            <Inline text={cell} renderBlank={renderBlank} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "image":
            return (
              <figure key={i}>
                <Image
                  src={block.src}
                  alt={block.alt}
                  width={960}
                  height={640}
                  className="h-auto w-full rounded-2xl ring-1 ring-[var(--mp-line)]"
                />
                {block.caption && (
                  <figcaption className="mt-2 text-[13px] text-[var(--mp-muted)]">
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );
        }
      })}
    </div>
  );
}
