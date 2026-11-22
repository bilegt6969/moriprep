"use client";

import { auth } from "@/lib/firebase";
import { onAuthStateChanged, type User } from "firebase/auth";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Crown,
  Medal,
  RefreshCw,
  Search,
  Target,
  Trophy,
  Users,
} from "lucide-react";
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
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function LearnerAvatar({
  entry,
  className,
}: {
  entry: LeaderboardEntry;
  className: string;
}) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#eaf3ff] font-semibold text-[#0068d1] ${className}`}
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
          className="h-[68px] animate-pulse rounded-2xl bg-[#f3f3ef]"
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

  const podium = leaderboard?.entries.slice(0, 3) ?? [];
  const currentUser = leaderboard?.currentUser;

  return (
    <main className="min-h-full bg-white font-sans antialiased">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto w-full max-w-6xl px-2 pb-24 pt-4 md:px-6 md:pt-8 lg:px-10"
      >
        <motion.header
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 grid items-end gap-6 md:mb-14 md:grid-cols-[1.2fr_0.8fr]"
        >
          <div>
            <p className="mb-3 text-[15px] font-medium tracking-[-0.01em] text-[#86868b]">
              Mori Prep community
            </p>
            <h1 className="max-w-4xl text-[42px] font-medium leading-[1.05] tracking-[-0.035em] text-[#1d1d1f] md:text-[68px]">
              Practice pays off.
            </h1>
            <p className="mt-4 max-w-2xl font-eb-garamond text-lg text-[#86868b] md:text-xl">
              See how the community is doing, and where your practice can take
              you.
            </p>
          </div>

          <div className="rounded-[28px] bg-[#f5f5f7] p-6 md:p-7">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-[14px] font-medium text-[#1d1d1f]">
                  <span className="relative flex h-2.5 w-2.5">
                    {!error && !refreshError && (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10b981]/50" />
                    )}
                    <span
                      className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                        error || refreshError ? "bg-[#f97316]" : "bg-[#10b981]"
                      }`}
                    />
                  </span>
                  {error
                    ? "Unable to connect"
                    : refreshError
                      ? "Retrying leaderboard update"
                      : "Auto-updates every 30 seconds"}
                </p>
                <p className="mt-1 pl-[18px] text-xs text-[#86868b]">
                  {lastUpdated
                    ? `Last updated ${new Date(lastUpdated).toLocaleTimeString(
                        [],
                        { hour: "numeric", minute: "2-digit" },
                      )}`
                    : error
                      ? "Try again to load current scores"
                      : "Connecting to practice data"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRefreshKey((key) => key + 1)}
                disabled={refreshing}
                aria-label="Refresh leaderboard"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#686e73] transition hover:bg-black/[0.05] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                />
              </button>
            </div>
            <div className="mt-6 flex items-end justify-between border-t border-black/[0.06] pt-5">
              <div>
                <p className="text-[30px] font-medium leading-none tracking-[-0.04em] text-[#1d1d1f]">
                  {leaderboard
                    ? leaderboard.participantCount.toLocaleString()
                    : "—"}
                </p>
                <p className="mt-2 text-[13px] text-[#86868b]">learners</p>
              </div>
              <p className="max-w-[150px] text-right text-[13px] leading-5 text-[#86868b]">
                1 point for every correct answer
              </p>
            </div>
          </div>
        </motion.header>

        {refreshError && !loading && (
          <div
            role="status"
            className="mb-4 rounded-2xl bg-[#fff4e5] px-5 py-3 text-sm text-[#8a5a18]"
          >
            Couldn&apos;t refresh the latest scores. Showing the last loaded
            results.
          </div>
        )}

        <section className="grid gap-3 md:gap-4 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="rounded-[28px] bg-[#1d1d1f] p-6 text-white md:p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-[#4da3ff]">
                <Crown className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[14px] font-medium text-white/50">
                  Your standing
                </p>
                <p className="mt-0.5 text-sm text-white/65">
                  {firebaseUser
                    ? currentUser
                      ? "Your progress, at a glance."
                      : "Your next step starts with practice."
                    : "Sign in to see your place."}
                </p>
              </div>
            </div>

            {loading ? (
              <div className="mt-8 h-20 animate-pulse rounded-2xl bg-white/10" />
            ) : currentUser ? (
              <div className="mt-8 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[48px] font-medium leading-none tracking-tighter">
                    #{currentUser.rank}
                  </p>
                  <p className="mt-1 text-sm text-white/50">
                    in the Mori community
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-semibold">
                    {currentUser.correctAnswers.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-white/50">correct answers</p>
                </div>
              </div>
            ) : (
              <div className="mt-8 rounded-2xl bg-white/[0.06] p-5">
                <p className="text-sm leading-6 text-white/65">
                  {firebaseUser
                    ? "Complete a practice question to earn your first point and appear on the board."
                    : "Join the community to save your progress and keep track of your rank."}
                </p>
              </div>
            )}

            {currentUser && (
              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5 text-sm">
                <span className="text-white/50">Practice accuracy</span>
                <span className="font-semibold text-[#6fcf97]">
                  {currentUser.accuracy}%
                </span>
              </div>
            )}
          </div>

          <div className="rounded-[28px] bg-[#f5f5f7] p-6 md:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-[#86868b]">
                  The top learners
                </p>
                <h2 className="mt-2 text-[26px] font-medium tracking-[-0.03em] text-[#1d1d1f] sm:text-[30px]">
                  Leading the way.
                </h2>
              </div>
              <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#1d1d1f] sm:flex">
                <Medal className="h-6 w-6" strokeWidth={1.6} />
              </div>
            </div>

            {loading ? (
              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="h-40 animate-pulse rounded-[22px] bg-white"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="mt-7 rounded-2xl bg-white p-5 text-sm text-[#805d4f]">
                The leaderboard could not be loaded. Try again in a moment.
              </div>
            ) : podium.length ? (
              <div className="mt-7 grid items-end gap-3 sm:grid-cols-3">
                {podium.map((entry, index) => {
                  const featured = index === 0;
                  return (
                    <motion.div
                      key={`${entry.rank}-${index}`}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.08, duration: 0.4 }}
                      className={`relative flex min-w-0 flex-col items-center rounded-3xl border px-4 text-center ${
                        featured
                          ? "border-transparent bg-[#1d1d1f] py-6 text-white sm:-translate-y-2 sm:py-8"
                          : "border-transparent bg-white py-5 text-[#1d1d1f]"
                      }`}
                    >
                      <span
                        className={`mb-3 flex h-7 w-7 items-center justify-center rounded-full ${
                          featured
                            ? "bg-[#4da3ff]/20 text-[#4da3ff]"
                            : "bg-[#f5f5f7] text-[#70776e]"
                        }`}
                      >
                        {featured ? (
                          <Crown className="h-4 w-4" />
                        ) : (
                          <Medal className="h-4 w-4" />
                        )}
                      </span>
                      <LearnerAvatar
                        entry={entry}
                        className={featured ? "h-14 w-14" : "h-12 w-12"}
                      />
                      <p className="mt-3 max-w-full truncate text-sm font-semibold">
                        {entry.name}
                      </p>
                      <p
                        className={`mt-1 text-xs ${
                          featured ? "text-white/50" : "text-[#86868b]"
                        }`}
                      >
                        {entry.correctAnswers.toLocaleString()} correct
                      </p>
                      <span
                        className={`mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] ${
                          featured ? "text-[#4da3ff]" : "text-[#86868b]"
                        }`}
                      >
                        Rank #{entry.rank}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-7 flex min-h-40 flex-col items-center justify-center rounded-3xl bg-white px-5 text-center">
                <Trophy className="mb-3 h-7 w-7 text-[#86868b]" />
                <p className="font-medium">Your name could be first.</p>
                <p className="mt-1 text-sm text-[#86868b]">
                  Be the first learner to earn a point.
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="mt-4 overflow-hidden rounded-[28px] bg-[#f5f5f7]">
          <div className="flex flex-col gap-5 border-b border-black/[0.06] px-5 py-6 sm:px-8 sm:py-7 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[14px] font-medium text-[#86868b]">
                Current standings
              </p>
              <h2 className="mt-2 text-[26px] font-medium tracking-[-0.03em] text-[#1d1d1f] sm:text-[30px]">
                All-time rankings
              </h2>
              <p className="mt-2 text-sm text-[#86868b]">
                Ranked by correct answers, with ties sharing the same rank.
              </p>
            </div>
            <div className="flex w-full items-center gap-2 md:w-auto">
              <label className="relative min-w-0 flex-1 md:w-64">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#969a92]" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Find a learner"
                  aria-label="Find a learner"
                  className="h-11 w-full rounded-full border border-transparent bg-white pl-10 pr-4 text-sm outline-none transition placeholder:text-[#a0a39c] focus:border-[#0080ff]/30 focus:ring-4 focus:ring-[#0080ff]/10"
                />
              </label>
            </div>
          </div>

          {loading ? (
            <LoadingRows />
          ) : error ? (
            <div className="px-6 py-16 text-center">
              <p className="font-medium">
                We couldn&apos;t reach the leaderboard.
              </p>
              <p className="mt-2 text-sm text-[#7b8078]">{error}</p>
              <button
                type="button"
                onClick={() => setRefreshKey((key) => key + 1)}
                className="mt-5 rounded-full bg-[#20211f] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#3b493d]"
              >
                Try again
              </button>
            </div>
          ) : filteredEntries.length ? (
            <div className="mx-3 mb-3 overflow-hidden rounded-[22px] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] border-collapse text-left">
                  <thead>
                    <tr className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#999d95]">
                      <th className="px-6 py-4 font-semibold sm:px-8">Rank</th>
                      <th className="px-4 py-4 font-semibold">Learner</th>
                      <th className="px-4 py-4 text-right font-semibold">
                        Correct
                      </th>
                      <th className="px-6 py-4 text-right font-semibold sm:px-8">
                        Accuracy
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEntries.map((entry, index) => (
                      <tr
                        key={`${entry.rank}-${index}`}
                        className={`border-t border-[#f0f0f2] transition-colors ${
                          entry.isCurrentUser
                            ? "bg-[#0080ff]/[0.06]"
                            : "hover:bg-[#f8f8fa]"
                        }`}
                      >
                        <td className="px-6 py-4 sm:px-8">
                          <span
                            className={`inline-flex min-w-10 items-center justify-center rounded-full px-2.5 py-1.5 text-xs font-semibold ${
                              entry.rank === 1
                                ? "bg-[#0080ff]/10 text-[#0068d1]"
                                : "bg-[#f5f5f7] text-[#686e73]"
                            }`}
                          >
                            #{entry.rank}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <LearnerAvatar
                              entry={entry}
                              className="h-10 w-10 text-xs"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {entry.name}
                                {entry.isCurrentUser && (
                                  <span className="ml-2 text-xs font-normal text-[#0080ff]">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="mt-0.5 text-xs text-[#969a92]">
                                {entry.totalQuestions.toLocaleString()}{" "}
                                questions
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right text-sm font-semibold tabular-nums">
                          {entry.correctAnswers.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-right sm:px-8">
                          <span className="inline-flex items-center gap-1.5 text-sm font-medium tabular-nums text-[#10b981]">
                            <Target className="h-3.5 w-3.5" />
                            {entry.accuracy}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="mx-3 mb-3 rounded-[22px] bg-white px-6 py-16 text-center">
              <Users className="mx-auto mb-3 h-7 w-7 text-[#9a9e96]" />
              <p className="font-medium">
                {search.trim()
                  ? "No learners match that search."
                  : "No scores yet. Be the first to practice."}
              </p>
              <p className="mt-2 text-sm text-[#7b8078]">
                {search.trim()
                  ? "Try another name."
                  : "Your correct answers will show up here."}
              </p>
              {!search.trim() && (
                <Link
                  href="/question-rush"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#20211f] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#3b493d]"
                >
                  Start practicing
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          )}
        </section>

        <p className="mt-6 text-center text-xs leading-5 text-[#999d95]">
          Your display name, profile photo, and practice totals appear on the
          leaderboard. Your email and other private profile details stay
          private.
        </p>
      </motion.div>
    </main>
  );
}
