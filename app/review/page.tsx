"use client";

import { getUserProgress } from "@/lib/dsat/questions-api";
import {
  MASTERY_STREAK,
  buildReviewQueue,
  reviewHref,
  rwReviewSessionHref,
  type ReviewItem,
  type ReviewQueue,
} from "@/lib/dsat/mistake-review";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  HUES,
  MpEmpty,
  MpPage,
  MpSection,
  MpSegmented,
  MpStat,
  Rise,
  SECTION_HUE,
} from "components/mp/kit";
import { CalendarClock, CheckCircle2, RotateCcw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Filter = "all" | "rw" | "math";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "rw", label: "Reading & Writing" },
  { value: "math", label: "Math" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function whenDue(date: Date | null, now: Date) {
  if (!date) return "";
  const days = Math.ceil((date.getTime() - now.getTime()) / DAY_MS);
  if (days <= 0) return "Due now";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days`;
}

function ReviewRow({ item, now }: { item: ReviewItem; now: Date }) {
  const hue = HUES[SECTION_HUE[item.section]];
  return (
    <li className="flex items-center gap-4 border-t border-[var(--mp-line)] px-4 py-3.5 first:border-t-0 sm:px-5">
      <span
        className="hidden h-9 shrink-0 items-center rounded-full px-3 text-[12px] font-semibold sm:flex"
        style={{ background: hue.t, color: hue.d }}
      >
        {item.section === "math" ? "Math" : "R&W"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-semibold tracking-[-0.01em]">
          {item.skill ?? item.domain ?? "Question"}
        </span>
        <span className="block truncate text-[12.5px] text-[var(--mp-muted)]">
          Missed {item.timesWrong}×
          {item.streak > 0 &&
            ` · ${item.streak} of ${MASTERY_STREAK} correct retries`}
          {item.status === "upcoming" && ` · ${whenDue(item.dueAt, now)}`}
        </span>
      </span>
      <Link
        href={reviewHref(item)}
        className="mp-btn mp-btn--soft mp-btn--sm mp-press shrink-0"
        aria-label={`Practice ${item.skill ?? "this question"} again`}
      >
        {item.status === "mastered" ? "Revisit" : "Practice"}
      </Link>
    </li>
  );
}

export default function MistakeNotebookPage() {
  const [authState, setAuthState] = useState<"loading" | "in" | "out">(
    "loading",
  );
  const [queue, setQueue] = useState<ReviewQueue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [showMastered, setShowMastered] = useState(false);
  const [now] = useState(() => new Date());

  useEffect(() => {
    if (!auth) {
      setAuthState("out");
      return;
    }
    return onAuthStateChanged(auth, (user) => setAuthState(user ? "in" : "out"));
  }, []);

  useEffect(() => {
    if (authState !== "in") return;
    let active = true;
    getUserProgress()
      .then((progress) => {
        if (active) setQueue(buildReviewQueue(progress as never, new Date()));
      })
      .catch((e) => {
        if (active)
          setError(e instanceof Error ? e.message : "Couldn't load your mistakes.");
      });
    return () => {
      active = false;
    };
  }, [authState]);

  const visible = useMemo(() => {
    const pick = (items: ReviewItem[]) =>
      filter === "all" ? items : items.filter((i) => i.section === filter);
    return queue
      ? { due: pick(queue.due), upcoming: pick(queue.upcoming), mastered: pick(queue.mastered) }
      : null;
  }, [queue, filter]);

  if (authState === "out") {
    return (
      <MpPage>
        <Rise className="mp-card mx-auto mt-10 max-w-lg text-center !p-10">
          <Image src="/character/student.png" alt="" width={120} height={120} className="mx-auto h-24 w-auto" />
          <h1 className="mp-h2 mt-5">Sign in to keep a mistake notebook.</h1>
          <p className="mp-lede mx-auto mt-2 max-w-sm !text-[15px]">
            Every question you miss is saved here and comes back when it&apos;s time to review it.
          </p>
          <Link href="/sign-in?next=/review" className="mp-btn mp-btn--ink mp-press mt-7">
            Sign in
          </Link>
        </Rise>
      </MpPage>
    );
  }

  const loading = authState === "loading" || (!queue && !error);
  const rwSession = visible ? rwReviewSessionHref(visible.due) : null;
  const firstMath = visible?.due.find((i) => i.section === "math");

  return (
    <MpPage>
      <Rise as="header" className="mb-10 md:mb-14">
        <p className="mp-eyebrow mb-3" style={{ color: HUES.orange.c }}>
          Mistake notebook
        </p>
        <h1 className="mp-display">Every miss comes back.</h1>
        <p className="mp-lede mt-4 max-w-[36rem]">
          Questions you got wrong return for review. Get one right{" "}
          {MASTERY_STREAK}{" "}
          times in a row, spaced out over a few days, and it&apos;s mastered.
        </p>
        {!loading && visible && visible.due.length > 0 && (
          <div className="mt-7 flex flex-wrap gap-2">
            {rwSession && (
              <Link href={rwSession} className="mp-btn mp-btn--ink mp-press">
                Review Reading &amp; Writing
              </Link>
            )}
            {firstMath && (
              <Link
                href={reviewHref(firstMath)}
                className={`mp-btn ${rwSession ? "mp-btn--soft" : "mp-btn--ink"} mp-press`}
              >
                Start with Math
              </Link>
            )}
          </div>
        )}
      </Rise>

      {error ? (
        <div className="mp-card">
          <MpEmpty
            art="/character/tutor.png"
            title="We couldn't load your mistakes."
            body={error}
            action={
              <button type="button" onClick={() => window.location.reload()} className="mp-btn mp-btn--ink mp-btn--sm mp-press">
                Try again
              </button>
            }
          />
        </div>
      ) : loading || !visible ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-busy="true" aria-label="Loading">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-[28px] bg-[#f5f5f7]" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Rise>
              <MpStat label="Due now" value={visible.due.length} hue="orange" icon={RotateCcw} foot="Ready to try again" />
            </Rise>
            <Rise>
              <MpStat label="Coming up" value={visible.upcoming.length} hue="blue" icon={CalendarClock} foot="Waiting for their next review" />
            </Rise>
            <Rise>
              <MpStat label="Mastered" value={visible.mastered.length} hue="green" icon={CheckCircle2} foot={`Right ${MASTERY_STREAK} times in a row`} />
            </Rise>
          </div>

          <MpSection
            title="Due now."
            sub="Most-missed first."
            action={<MpSegmented label="Section" options={FILTERS} value={filter} onChange={setFilter} />}
          >
            <div className="mp-card !p-2.5">
              {visible.due.length ? (
                <ul className="overflow-hidden rounded-[20px] bg-white shadow-[0_0_0_1px_var(--mp-line)]">
                  {visible.due.map((item) => (
                    <ReviewRow key={item.questionId} item={item} now={now} />
                  ))}
                </ul>
              ) : (
                <MpEmpty
                  art="/character/yoga-horse.png"
                  title={queue && queue.due.length + queue.upcoming.length + queue.mastered.length === 0 ? "No mistakes yet." : "Nothing due right now."}
                  body={
                    queue && queue.due.length + queue.upcoming.length + queue.mastered.length === 0
                      ? "Questions you miss in practice will show up here."
                      : "You're caught up. Come back when the next review is due."
                  }
                  action={
                    <Link href="/question-rush" className="mp-btn mp-btn--ink mp-btn--sm mp-press">
                      Keep practicing
                    </Link>
                  }
                />
              )}
            </div>
          </MpSection>

          {visible.upcoming.length > 0 && (
            <MpSection title="Coming up." sub="You got these right recently. They'll be back soon.">
              <ul className="mp-card overflow-hidden !p-0">
                {visible.upcoming.map((item) => (
                  <ReviewRow key={item.questionId} item={item} now={now} />
                ))}
              </ul>
            </MpSection>
          )}

          {visible.mastered.length > 0 && (
            <MpSection title="Mastered." sub="Former mistakes you now get right.">
              {showMastered ? (
                <ul className="mp-card overflow-hidden !p-0">
                  {visible.mastered.map((item) => (
                    <ReviewRow key={item.questionId} item={item} now={now} />
                  ))}
                </ul>
              ) : (
                <button type="button" onClick={() => setShowMastered(true)} className="mp-btn mp-btn--soft mp-press">
                  Show {visible.mastered.length} mastered
                </button>
              )}
            </MpSection>
          )}
        </>
      )}
    </MpPage>
  );
}
