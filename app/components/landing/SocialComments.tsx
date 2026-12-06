"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import {
  SOCIAL_COMMENTS,
  SOCIAL_PROFILES,
  type SocialComment,
  type SocialPlatform,
} from "./social-comments";
import { ArrowUpRight } from "./ui";

function InstagramGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5.2"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle cx="12" cy="12" r="4.1" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="17.3" cy="6.7" r="1.15" fill="currentColor" />
    </svg>
  );
}

function TikTokGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
    </svg>
  );
}

const PLATFORM: Record<
  SocialPlatform,
  { name: string; Glyph: typeof InstagramGlyph; color: string }
> = {
  instagram: { name: "Instagram", Glyph: InstagramGlyph, color: "#d62976" },
  tiktok: { name: "TikTok", Glyph: TikTokGlyph, color: "#121212" },
};

// Stable avatar tint per handle, from the landing accent set.
const TINTS = [
  "#018dff",
  "#34c759",
  "#ff5310",
  "#f5a524",
  "#9553f9",
  "#f966ac",
];
const tint = (handle: string) =>
  TINTS[[...handle].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];

function Avatar({ comment }: { comment: SocialComment }) {
  const [failed, setFailed] = useState(false);
  if (comment.avatar && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={comment.avatar}
        alt=""
        width={32}
        height={32}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-8 w-8 shrink-0 rounded-full object-cover shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)]"
      />
    );
  }
  return (
    <span
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.8125rem] font-semibold uppercase text-white"
      style={{ background: tint(comment.handle) }}
      aria-hidden="true"
    >
      {comment.handle.replace(/[^a-z0-9]/gi, "").charAt(0) || "?"}
    </span>
  );
}

function CommentCard({
  comment,
  hidden,
}: {
  comment: SocialComment;
  hidden?: boolean;
}) {
  const { name, Glyph, color } = PLATFORM[comment.platform];
  return (
    <li className="lp-comment" aria-hidden={hidden || undefined}>
      <div className="flex items-center gap-2.5">
        <Avatar comment={comment} />
        <p className="min-w-0 flex-1 truncate text-[0.875rem] font-semibold tracking-[-0.01em] text-[#121212]">
          @{comment.handle}
        </p>
        <span className="shrink-0" style={{ color }} title={name}>
          <Glyph className="h-[1.125rem] w-[1.125rem]" />
          <span className="sr-only">on {name}</span>
        </span>
      </div>
      <p className="text-[0.9375rem] leading-[1.5] tracking-[-0.005em] text-[#343433]">
        {comment.text}
      </p>
      {(comment.likes != null || comment.url) && (
        <div className="mt-auto flex items-center justify-between text-[0.8125rem] text-[#8a8580]">
          {comment.likes != null ? (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Heart
                className="h-3.5 w-3.5"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              {comment.likes.toLocaleString("en-US")}
              <span className="sr-only">likes</span>
            </span>
          ) : (
            <span />
          )}
          {comment.url && (
            <a
              href={comment.url}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={hidden ? -1 : undefined}
              className="inline-flex items-center gap-1 font-medium hover:text-[#121212]"
            >
              View on {name}
              <ArrowUpRight />
            </a>
          )}
        </div>
      )}
    </li>
  );
}

function PlaceholderCard({
  platform,
  hidden,
}: {
  platform: SocialPlatform;
  hidden?: boolean;
}) {
  const { Glyph, color } = PLATFORM[platform];
  return (
    <li
      className="lp-comment border border-dashed border-[#d9d5cf] !shadow-none"
      aria-hidden={hidden || undefined}
    >
      <div className="flex items-center gap-2.5">
        <span className="h-8 w-8 rounded-full bg-[#efece8]" />
        <span className="h-2.5 w-24 rounded-full bg-[#efece8]" />
        <span className="ml-auto" style={{ color }}>
          <Glyph className="h-[1.125rem] w-[1.125rem]" />
        </span>
      </div>
      <p className="text-[0.8125rem] leading-[1.5] text-[#a8a5a2]">
        Placeholder. Add real comments in
        <br />
        <code className="text-[0.75rem]">
          app/components/landing/social-comments.ts
        </code>
      </p>
    </li>
  );
}

function Row({
  comments,
  reverse,
}: {
  comments: SocialComment[];
  reverse?: boolean;
}) {
  const cls = reverse
    ? "lp-comments__track lp-comments__track--rev"
    : "lp-comments__track";
  // A short list is repeated so one copy of the track is wider than the
  // screen; the second copy makes the -50% loop seamless. Only the first
  // pass is exposed to assistive tech.
  const loop = Array.from(
    { length: Math.ceil(6 / comments.length) },
    () => comments,
  ).flat();
  return (
    <ul className={cls}>
      {loop.map((c, i) => (
        <CommentCard key={`a${i}`} comment={c} hidden={i >= comments.length} />
      ))}
      {loop.map((c, i) => (
        <CommentCard key={`b${i}`} comment={c} hidden />
      ))}
    </ul>
  );
}

/** Instagram and TikTok comments in two drifting rows. */
export function SocialComments() {
  const comments = SOCIAL_COMMENTS;
  const isDev = process.env.NODE_ENV !== "production";
  if (comments.length === 0 && !isDev) return null;

  const half = Math.ceil(comments.length / 2);
  const rows =
    comments.length >= 6
      ? [comments.slice(0, half), comments.slice(half)]
      : [comments];
  const profiles = (Object.keys(SOCIAL_PROFILES) as SocialPlatform[]).filter(
    (p) => SOCIAL_PROFILES[p],
  );

  return (
    <section aria-labelledby="comments-heading">
      <div className="lp-container">
        <div className="lp-section !pb-0 lp-hairline">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h2 id="comments-heading" className="lp-title">
                Straight from the comments.
              </h2>
              <p className="lp-lede mt-5">
                What students say about Mori Prep on Instagram and TikTok.
              </p>
            </div>
            {profiles.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {profiles.map((p) => {
                  const { name, Glyph } = PLATFORM[p];
                  return (
                    <a
                      key={p}
                      href={SOCIAL_PROFILES[p]!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lp-press inline-flex h-10 items-center gap-2 rounded-full bg-[#f6f5f3] px-4 text-[0.9375rem] font-medium tracking-[-0.01em] text-[#121212] hover:bg-[#efece8]"
                    >
                      <Glyph className="h-4 w-4" />
                      {name}
                      <ArrowUpRight />
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="lp-comments__rows pb-[clamp(4.5rem,9vw,7.5rem)]">
        {comments.length === 0
          ? [false, true].map((rev) => (
              <ul
                key={String(rev)}
                className={
                  rev
                    ? "lp-comments__track lp-comments__track--rev"
                    : "lp-comments__track"
                }
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <PlaceholderCard
                    key={i}
                    platform={(i + (rev ? 1 : 0)) % 2 ? "tiktok" : "instagram"}
                    hidden={i >= 6}
                  />
                ))}
              </ul>
            ))
          : rows.map((row, i) => (
              <Row key={i} comments={row} reverse={i === 1} />
            ))}
      </div>
    </section>
  );
}
