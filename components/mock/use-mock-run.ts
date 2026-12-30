"use client";

import { useAuthUid } from "@/hooks/use-auth-uid";
import { gradeAttempt, readStored, store } from "@/lib/mock/client";
import type { ChoiceKey, MockAnswers, MockResult, PublicMockTest } from "@/lib/mock/types";
import { useCallback, useEffect, useRef, useState } from "react";

/** An unfinished test, kept so a refresh or a lost connection loses nothing. */
interface Run {
  attemptId: string;
  answers: MockAnswers;
  flagged: number[];
  endsAt: number | null;
}
/** A finished test not saved to an account yet. */
interface Pending {
  attemptId: string;
  answers: MockAnswers;
  at: number;
}

const PENDING_FOR_MS = 24 * 60 * 60 * 1000;

/** Everything a mock test does apart from how it looks. */
export function useMockRun(test: PublicMockTest, waitForStart: boolean) {
  const { uid, ready } = useAuthUid();
  const runKey = `mp_mock_run_${test.id}`;
  const pendingKey = `mp_mock_done_${test.id}`;

  const [run, setRun] = useState<Run | null>(null);
  const [graded, setGraded] = useState<{ result: MockResult; saved: boolean } | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "running" | "marking" | "done">("loading");
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const update = useCallback(
    (next: Run) => {
      setRun(next);
      store(runKey, next);
    },
    [runKey],
  );

  const start = useCallback(() => {
    setGraded(null);
    setError(null);
    setNow(Date.now());
    store(pendingKey, null);
    update({
      attemptId: crypto.randomUUID(),
      answers: {},
      flagged: [],
      endsAt: test.durationMin === null ? null : Date.now() + test.durationMin * 60_000,
    });
    setPhase("running");
  }, [pendingKey, test.durationMin, update]);

  const mark = useCallback(
    async (attempt: Pending) => {
      setPhase("marking");
      setError(null);
      // Kept until it is safely in an account, so signing up saves it.
      store(pendingKey, attempt);
      try {
        const { result, saved } = await gradeAttempt({
          testId: test.id,
          attemptId: attempt.attemptId,
          answers: attempt.answers,
        });
        setGraded({ result, saved });
        store(runKey, null);
        if (saved) store(pendingKey, null);
        setPhase("done");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't mark your answers.");
        setPhase("running");
      }
    },
    [pendingKey, runKey, test.id],
  );

  // Pick up where this browser left off, once we know who is signed in.
  const opened = useRef(false);
  useEffect(() => {
    if (!ready || opened.current) return;
    opened.current = true;
    const saved = readStored<Run>(runKey);
    const pending = readStored<Pending>(pendingKey);
    if (saved?.attemptId) {
      setRun(saved);
      setPhase("running");
    } else if (pending?.attemptId && Date.now() - pending.at < PENDING_FOR_MS) {
      setRun({ attemptId: pending.attemptId, answers: pending.answers, flagged: [], endsAt: null });
      void mark(pending);
    } else if (waitForStart) {
      setPhase("ready");
    } else {
      start();
    }
  }, [ready, runKey, pendingKey, waitForStart, mark, start]);

  const handIn = useCallback(() => {
    if (run) void mark({ attemptId: run.attemptId, answers: run.answers, at: Date.now() });
  }, [run, mark]);

  const endsAt = run?.endsAt ?? null;
  const left = endsAt === null ? null : Math.max(0, endsAt - now);
  useEffect(() => {
    if (phase !== "running" || endsAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [phase, endsAt]);

  // Time is up: hand in once. If that fails, the button tries again.
  const timedOut = useRef<string | null>(null);
  useEffect(() => {
    if (phase !== "running" || !run || left !== 0 || timedOut.current === run.attemptId) return;
    timedOut.current = run.attemptId;
    handIn();
  }, [phase, run, left, handIn]);

  const answer = (n: number, key: ChoiceKey) => {
    if (run && left !== 0) update({ ...run, answers: { ...run.answers, [n]: key } });
  };
  const toggleFlag = (n: number) => {
    if (!run) return;
    const flagged = run.flagged.includes(n) ? run.flagged.filter((x) => x !== n) : [...run.flagged, n];
    update({ ...run, flagged });
  };

  return { uid, phase, run, graded, error, left, start, handIn, answer, toggleFlag };
}
