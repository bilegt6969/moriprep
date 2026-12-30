"use client";

import { auth } from "@/lib/firebase";
import { onAuthStateChanged, type User } from "firebase/auth";
import { HUES, MpEmpty, MpIcon, MpPage, MpSection, Rise } from "components/mp/kit";
import { motion, useReducedMotion } from "framer-motion";
import { Crown, RefreshCw, Search, Trophy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

const REFRESH_INTERVAL_MS = 30_000;

type LeaderboardEntry = {
  rank: number;
  name: string;
  photoURL: string | null;
  correctAnswers: number;
  totalQuestions: number;
  accuracy: number;
  isCurrentUser: boolean;
};

type LeaderboardResponse = {
  entries: LeaderboardEntry[];
  participantCount: number;
  currentUser: {
    rank: number;
    correctAnswers: number;
    totalQuestions: number;
    accuracy: number;
  } | null;
  updatedAt: string;
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => (/^\d+$/.test(part) ? part : (part[0]?.toUpperCase() ?? "")))
    .join("");
}

// Each learner keeps the same friendly color everywhere.
const AVATAR_TINTS = [
  [HUES.blue.t, HUES.blue.d],
  [HUES.green.t, HUES.green.d],
  [HUES.orange.t, HUES.orange.d],
  [HUES.pink.t, HUES.pink.d],
  [HUES.purple.t, HUES.purple.d],
  [HUES.teal.t, HUES.teal.d],
] as const;
const hashName = (name: string) =>
  [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const MEDALS = [
  { color: "#ffb21e", tint: "#fff5dc", label: "1st" },
  { color: "#a1a1aa", tint: "#f1f1f3", label: "2nd" },
  { color: "#d0864a", tint: "#fbeee4", label: "3rd" },
];

const accuracyColor = (a: number) =>
  a >= 80 ? HUES.green.d : a >= 60 ? HUES.yellow.d : HUES.orange.d;

function LearnerAvatar({
  entry,
  className,
}: {
  entry: LeaderboardEntry;
  className: string;
}) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold ${className}`}
      style={{ background: AVATAR_TINTS[hashName(entry.name) % AVATAR_TINTS.length][0], color: AVATAR_TINTS[hashName(entry.name) % AVATAR_TINTS.length][1] }}
    >
      {entry.photoURL ? (
        <Image
          src={entry.photoURL}
          alt=""
          fill
          unoptimized
          sizes="56px"
          className="object-cover"
        />
      ) : (
        initials(entry.name)
      )}
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-3 p-4 sm:p-6" aria-label="Loading leaderboard">
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          className="h-[60px] animate-pulse rounded-2xl bg-black/[0.05]"
        />
      ))}
    </div>
  );
}

export default function LeaderboardPage() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, setFirebaseUser);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let requestInFlight = false;

    async function loadLeaderboard() {
      if (!active || requestInFlight) return;
      requestInFlight = true;
      setRefreshing(true);
      if (!hasLoadedRef.current) {
        setLoading(true);
        setError(null);
      }

      try {
        const headers = new Headers();
        if (firebaseUser) {
          headers.set(
            "Authorization",
            `Bearer ${await firebaseUser.getIdToken()}`,
          );
        }

        const response = await fetch("/api/leaderboard", {
          headers,
          cache: "no-store",
          signal: controller.signal,
        });
        const result = (await response.json()) as
          | LeaderboardResponse
          | { error?: string };

        if (!response.ok) {
          throw new Error(
            "error" in result && result.error
              ? result.error
              : "Unable to load leaderboard right now.",
          );
        }

        const data = result as LeaderboardResponse;
        setLeaderboard(data);
        setLastUpdated(data.updatedAt);
        setRefreshError(null);
        hasLoadedRef.current = true;
      } catch (loadError) {
        if (controller.signal.aborted) return;
        const message =
          loadError instanceof Error
            ? loadError.message
            : "Unable to load leaderboard right now.";
        if (hasLoadedRef.current) {
          setRefreshError(message);
        } else {
          setError(message);
        }
      } finally {
        requestInFlight = false;
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    void loadLeaderboard();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadLeaderboard();
    }, REFRESH_INTERVAL_MS);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void loadLeaderboard();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [firebaseUser, refreshKey]);

  const filteredEntries = useMemo(() => {
    const entries = leaderboard?.entries ?? [];
    const normalizedSearch = search.trim().toLowerCase();
    return normalizedSearch
      ? entries.filter((entry) =>
          entry.name.toLowerCase().includes(normalizedSearch),
        )
      : entries;
  }, [leaderboard, search]);

  const reduce = useReducedMotion();
  const top3 = leaderboard?.entries.slice(0, 3) ?? [];
  // Classic podium order: 2nd, 1st, 3rd.
  const podium =
    top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;
  const currentUser = leaderboard?.currentUser;
  const statusText = error
    ? "Can't connect right now"
    : refreshError
      ? "Retrying update…"
      : "Live · updates every 30s";

  return (
    <MpPage>
      <Rise as="header" className="mb-10 flex flex-col gap-6 md:mb-14 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0 max-w-[40rem]">
          <p className="mp-eyebrow mb-3" style={{ color: HUES.yellow.d }}>
            Leaderboard
          </p>
          <h1 className="mp-display">Practice pays off.</h1>
          <p className="mp-lede mt-4 max-w-[32rem]">
            One point for every correct answer. See how the Mori community is doing, and where
            your practice can take you.
          </p>
        </div>
        <div className="flex items-center gap-3 md:pb-2">
          <div className="text-right">
            <p className="flex items-center justify-end gap-2 text-[13px] font-semibold">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: error || refreshError ? HUES.orange.c : HUES.green.c }}
              />
              {statusText}
            </p>
            <p className="mt-0.5 text-[12px] text-[var(--mp-muted)]">
              {leaderboard ? `${leaderboard.participantCount.toLocaleString()} learners` : "Connecting…"}
              {lastUpdated &&
                ` · ${new Date(lastUpdated).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={refreshing}
            aria-label="Refresh leaderboard"
            className="mp-press grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--mp-panel)] text-[var(--mp-muted)] outline-none hover:text-[var(--mp-ink)] focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </Rise>

      {refreshError && !loading && (
        <p role="status" className="mb-4 rounded-2xl px-5 py-3 text-sm" style={{ background: HUES.yellow.t, color: HUES.yellow.d }}>
          Couldn&apos;t refresh the latest scores. Showing the last loaded results.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Podium */}
        <Rise className="mp-card lg:col-span-8">
          <p className="mp-h3">Top of the class</p>
          {loading ? (
            <div className="mt-6 grid grid-cols-3 items-end gap-3">
              {[150, 190, 130].map((h, i) => (
                <div key={i} className="animate-pulse rounded-[22px] bg-white" style={{ height: h }} />
              ))}
            </div>
          ) : error ? (
            <p className="mt-6 rounded-2xl bg-white p-5 text-sm text-[var(--mp-muted)]">
              The leaderboard couldn&apos;t be loaded. Try again in a moment.
            </p>
          ) : podium.length ? (
            <ol className="mt-6 grid grid-cols-3 items-end gap-2 sm:gap-3">
              {podium.map((entry, i) => {
                const place = entry.rank - 1;
                const medal = MEDALS[Math.min(place, 2)];
                const first = entry.rank === 1;
                return (
                  <motion.li
                    key={`${entry.rank}-${entry.name}`}
                    initial={reduce ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", bounce: 0, duration: 0.5, delay: 0.1 + i * 0.06 }}
                    className="flex min-w-0 flex-col items-center"
                  >
                    <div className="relative">
                      <LearnerAvatar entry={entry} className={first ? "h-16 w-16 text-lg sm:h-[72px] sm:w-[72px]" : "h-12 w-12 sm:h-14 sm:w-14"} />
                      {first && (
                        <Crown
                          className="absolute -top-4 left-1/2 h-5 w-5 -translate-x-1/2"
                          style={{ color: medal.color }}
                          fill={medal.color}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="mt-2.5 max-w-full truncate text-[13.5px] font-semibold sm:text-[14.5px]">
                      {entry.name}
                      {entry.isCurrentUser && <span className="sr-only"> (you)</span>}
                    </p>
                    <p className="text-[12px] text-[var(--mp-muted)] sm:text-[13px]">
                      {entry.correctAnswers.toLocaleString()} pts
                    </p>
                    <div
                      className="mt-3 grid w-full place-items-center rounded-t-[18px] text-[22px] font-semibold tracking-[-0.04em] sm:text-[28px]"
                      style={{
                        background: medal.tint,
                        color: medal.color,
                        height: first ? 120 : place === 1 ? 92 : 72,
                      }}
                    >
                      {medal.label}
                    </div>
                  </motion.li>
                );
              })}
            </ol>
          ) : (
            <MpEmpty art="/character/student.png" title="Your name could be first." body="Be the first learner to earn a point." />
          )}
        </Rise>

        {/* Your standing */}
        <Rise className="mp-card flex flex-col lg:col-span-4">
          <div className="flex items-center gap-2.5">
            <MpIcon icon={Trophy} hue="yellow" size={28} />
            <p className="text-[14px] font-semibold" style={{ color: HUES.yellow.d }}>
              Your standing
            </p>
          </div>
          {loading ? (
            <div className="mt-8 h-24 animate-pulse rounded-2xl bg-white" />
          ) : currentUser ? (
            <>
              <p className="mp-num mt-8 text-[64px]">#{currentUser.rank}</p>
              <p className="mt-2 text-[14px] text-[var(--mp-muted)]">
                of {leaderboard?.participantCount.toLocaleString()} learners
              </p>
              <div className="mp-inset mt-auto grid grid-cols-2 divide-x divide-[var(--mp-line)] pt-0">
                <div className="px-4 py-3.5">
                  <p className="text-[12px] text-[var(--mp-muted)]">Points</p>
                  <p className="mt-0.5 text-[18px] font-semibold tabular-nums">{currentUser.correctAnswers.toLocaleString()}</p>
                </div>
                <div className="px-4 py-3.5">
                  <p className="text-[12px] text-[var(--mp-muted)]">Accuracy</p>
                  <p className="mt-0.5 text-[18px] font-semibold tabular-nums" style={{ color: accuracyColor(currentUser.accuracy) }}>
                    {currentUser.accuracy}%
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="mt-auto pt-8">
              <p className="text-[22px] font-semibold leading-tight tracking-[-0.03em]">
                {firebaseUser ? "Answer one question to get on the board." : "Sign in to see your place."}
              </p>
              <Link
                href={firebaseUser ? "/question-rush" : "/sign-in?next=/leaderboard"}
                className="mp-btn mp-btn--ink mp-btn--sm mp-press mt-5"
              >
                {firebaseUser ? "Start practicing" : "Sign in"}
              </Link>
            </div>
          )}
        </Rise>
      </div>

      <MpSection
        title="All-time rankings."
        sub="Ranked by correct answers. Ties share a rank."
        action={
          <label className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mp-faint)]" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find a learner"
              aria-label="Find a learner"
              className="mp-input w-full !rounded-full !bg-[var(--mp-panel)] pl-10 !shadow-none focus:!shadow-[0_0_0_2px_var(--mp-blue)]"
            />
          </label>
        }
      >
        <div className="mp-card !p-2.5">
          {loading ? (
            <LoadingRows />
          ) : error ? (
            <MpEmpty
              art="/character/tutor.png"
              title="We couldn't reach the leaderboard."
              body={error}
              action={
                <button type="button" onClick={() => setRefreshKey((key) => key + 1)} className="mp-btn mp-btn--ink mp-btn--sm mp-press">
                  Try again
                </button>
              }
            />
          ) : filteredEntries.length ? (
            <ol className="overflow-hidden rounded-[20px] bg-white shadow-[0_0_0_1px_var(--mp-line)]">
              <li aria-hidden="true" className="hidden grid-cols-[64px_1fr_96px_96px] gap-3 px-5 py-3 text-[12px] font-semibold text-[var(--mp-faint)] sm:grid">
                <span>Rank</span>
                <span>Learner</span>
                <span className="text-right">Points</span>
                <span className="text-right">Accuracy</span>
              </li>
              {filteredEntries.map((entry, index) => {
                const medal = entry.rank <= 3 ? MEDALS[entry.rank - 1] : null;
                return (
                  <li
                    key={`${entry.rank}-${index}`}
                    aria-current={entry.isCurrentUser ? "true" : undefined}
                    className="grid grid-cols-[44px_1fr_auto] items-center gap-3 border-t border-[var(--mp-line)] px-4 py-3 sm:grid-cols-[64px_1fr_96px_96px] sm:px-5"
                    style={entry.isCurrentUser ? { background: HUES.blue.t } : undefined}
                  >
                    <span
                      className="grid h-8 min-w-8 place-items-center justify-self-start rounded-full px-2 text-[13px] font-semibold tabular-nums"
                      style={medal ? { background: medal.tint, color: medal.color } : { color: "var(--mp-muted)" }}
                    >
                      {entry.rank}
                    </span>
                    <span className="flex min-w-0 items-center gap-3">
                      <LearnerAvatar entry={entry} className="h-9 w-9 text-xs" />
                      <span className="min-w-0">
                        <span className="block truncate text-[14.5px] font-semibold tracking-[-0.01em]">
                          {entry.name}
                          {entry.isCurrentUser && (
                            <span className="ml-2 text-[12px] font-semibold" style={{ color: HUES.blue.c }}>
                              You
                            </span>
                          )}
                        </span>
                        <span className="block text-[12.5px] text-[var(--mp-muted)]">
                          {entry.totalQuestions.toLocaleString()} answered
                          <span className="sm:hidden"> · {entry.accuracy}%</span>
                        </span>
                      </span>
                    </span>
                    <span className="text-right text-[15px] font-semibold tabular-nums">
                      {entry.correctAnswers.toLocaleString()}
                    </span>
                    <span
                      className="hidden text-right text-[14px] font-semibold tabular-nums sm:block"
                      style={{ color: accuracyColor(entry.accuracy) }}
                    >
                      {entry.accuracy}%
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <MpEmpty
              art="/character/student.png"
              title={search.trim() ? "No learners match that search." : "No scores yet."}
              body={search.trim() ? "Try another name." : "Be the first to practice. Your correct answers will show up here."}
              action={
                !search.trim() && (
                  <Link href="/question-rush" className="mp-btn mp-btn--ink mp-btn--sm mp-press">
                    Start practicing
                  </Link>
                )
              }
            />
          )}
        </div>
        <p className="mt-5 text-center text-[12.5px] leading-5 text-[var(--mp-muted)]">
          Your display name, photo and practice totals appear here. Your email and other details stay private.
        </p>
      </MpSection>
    </MpPage>
  );
}
