"use client";

import { db } from "@/lib/firebase";
import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { useCallback, useEffect, useRef, useState } from "react";

export type AnswerRecord = { isCorrect: boolean; answer: string };
type Answers = Map<string, AnswerRecord>;

/** One document per student: `answeredQuestions` (map) + `markedQuestions` (array). */
const COLLECTION = "userAnsweredQuestions";

// Before progress was kept per account, every visitor on a browser shared these.
const LEGACY_ANSWERS = "answeredQuestions";
const LEGACY_MARKED = "markedQuestions";

const answersKey = (owner: string) => `answeredQuestions_${owner}`;
const markedKey = (owner: string) => `markedQuestions_${owner}`;

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function isRecord(v: unknown): v is AnswerRecord {
  return (
    !!v &&
    typeof v === "object" &&
    typeof (v as AnswerRecord).isCorrect === "boolean"
  );
}

function toAnswers(entries: unknown): Answers {
  const out: Answers = new Map();
  if (!Array.isArray(entries)) return out;
  for (const e of entries) {
    if (Array.isArray(e) && typeof e[0] === "string" && isRecord(e[1])) {
      out.set(e[0], {
        isCorrect: e[1].isCorrect,
        answer: String(e[1].answer ?? ""),
      });
    }
  }
  return out;
}

/** Answers older versions saved per question as `attempts_<owner>_<questionId>`. */
function readAttemptKeys(owner: string): Answers {
  const out: Answers = new Map();
  const prefix = `attempts_${owner}_`;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    const attempts = readJSON<{ isCorrect?: boolean; answer?: string }[]>(
      key,
      [],
    );
    const last = attempts[attempts.length - 1];
    if (last && typeof last.isCorrect === "boolean") {
      out.set(key.slice(prefix.length), {
        isCorrect: last.isCorrect,
        answer: String(last.answer ?? ""),
      });
    }
  }
  return out;
}

function clearLegacy() {
  localStorage.removeItem(LEGACY_ANSWERS);
  localStorage.removeItem(LEGACY_MARKED);
}

/** This browser's copy for one identity (the source of truth for guests). */
function readLocal(owner: string, adoptLegacy: boolean) {
  const answers = toAnswers(readJSON(answersKey(owner), []));
  const marked = new Set(readJSON<string[]>(markedKey(owner), []));
  readAttemptKeys(owner).forEach((v, k) => {
    if (!answers.has(k)) answers.set(k, v);
  });
  if (adoptLegacy) {
    toAnswers(readJSON(LEGACY_ANSWERS, [])).forEach((v, k) => {
      if (!answers.has(k)) answers.set(k, v);
    });
    readJSON<string[]>(LEGACY_MARKED, []).forEach((id) => marked.add(id));
  }
  return { answers, marked };
}

function writeLocal(owner: string, answers: Answers, marked: Set<string>) {
  try {
    localStorage.setItem(answersKey(owner), JSON.stringify([...answers]));
    localStorage.setItem(markedKey(owner), JSON.stringify([...marked]));
  } catch {
    // Storage full or blocked: the in-memory state still works.
  }
}

/**
 * Copies answers and marks that only exist on this device (older local
 * storage, or the per-question `userProgress` docs) into the student's
 * document. Only ever adds: answers are never removed, and the only marks
 * copied are the legacy shared ones, so a mark cleared on another device
 * isn't brought back.
 */
async function backfill(
  uid: string,
  remote: Answers,
  remoteMarked: Set<string>,
) {
  if (!db) return;
  const add: Record<string, AnswerRecord> = {};
  const consider = (id: string, rec: AnswerRecord) => {
    if (!remote.has(id) && !(id in add)) add[id] = rec;
  };
  readAttemptKeys(uid).forEach((v, k) => consider(k, v));
  toAnswers(readJSON(LEGACY_ANSWERS, [])).forEach((v, k) => consider(k, v));
  const marks = readJSON<string[]>(LEGACY_MARKED, []).filter(
    (id) => !remoteMarked.has(id),
  );

  try {
    const snap = await getDocs(
      query(collection(db, "userProgress"), where("userId", "==", uid)),
    );
    snap.forEach((d) => {
      const data = d.data();
      const id = data.questionId || data.question_id;
      const last = Array.isArray(data.attempts)
        ? data.attempts[data.attempts.length - 1]
        : null;
      if (id && last && typeof last.isCorrect === "boolean") {
        consider(String(id), {
          isCorrect: last.isCorrect,
          answer: String(last.answer ?? ""),
        });
      }
    });
  } catch {
    // Older history may not be readable from the browser; skip it.
  }

  if (Object.keys(add).length || marks.length) {
    await setDoc(
      doc(db, COLLECTION, uid),
      {
        userId: uid,
        ...(Object.keys(add).length ? { answeredQuestions: add } : {}),
        ...(marks.length ? { markedQuestions: arrayUnion(...marks) } : {}),
        lastUpdated: new Date().toISOString(),
      },
      { merge: true },
    );
  }
  clearLegacy();
}

/**
 * The student's question-bank progress, live. Signed in, it follows their
 * Firestore document with a listener, so an answer or bookmark made in
 * another tab or on another device shows up immediately. Guests keep it on
 * this device, synced across tabs.
 */
export function useLiveQuestionProgress(uid: string | null, ready: boolean) {
  const [state, setState] = useState<{
    owner: string | null;
    answered: Answers;
    marked: Set<string>;
  }>({ owner: null, answered: new Map(), marked: new Set() });
  const [settled, setSettled] = useState(false);
  const [live, setLive] = useState(false);
  const markedRef = useRef(state.marked);
  markedRef.current = state.marked;

  useEffect(() => {
    if (!ready) return;
    const owner = uid ?? "guest";
    setSettled(false);
    setLive(false);

    if (!uid || !db) {
      const local = readLocal(owner, true);
      setState({ owner, answered: local.answers, marked: local.marked });
      writeLocal(owner, local.answers, local.marked);
      clearLegacy();
      setSettled(true);
      const onStorage = (e: StorageEvent) => {
        if (e.key !== answersKey(owner) && e.key !== markedKey(owner)) return;
        const next = readLocal(owner, false);
        setState({ owner, answered: next.answers, marked: next.marked });
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    }

    // Paint the last known state right away; the listener replaces it.
    const cached = readLocal(owner, false);
    setState({ owner, answered: cached.answers, marked: cached.marked });

    let first = true;
    const unsubscribe = onSnapshot(
      doc(db, COLLECTION, uid),
      // Also hear when the cached copy is confirmed by the server, for `live`
      { includeMetadataChanges: true },
      (snap) => {
        const data = snap.data() ?? {};
        const answered: Answers = new Map();
        for (const [id, rec] of Object.entries(data.answeredQuestions ?? {})) {
          if (isRecord(rec)) {
            answered.set(id, {
              isCorrect: rec.isCorrect,
              answer: String(rec.answer ?? ""),
            });
          }
        }
        const marked = new Set<string>(
          Array.isArray(data.markedQuestions) ? data.markedQuestions : [],
        );
        setState({ owner, answered, marked });
        writeLocal(owner, answered, marked);
        setLive(!snap.metadata.fromCache);
        setSettled(true);
        if (first) {
          first = false;
          backfill(uid, answered, marked).catch((err) =>
            console.error("Couldn't copy older progress:", err),
          );
        }
      },
      (err) => {
        console.error("Live question progress unavailable:", err);
        setLive(false);
        setSettled(true);
      },
    );
    return unsubscribe;
  }, [uid, ready]);

  const recordAnswer = useCallback(
    (questionId: string, rec: AnswerRecord) => {
      setState((s) => {
        const answered = new Map(s.answered).set(questionId, rec);
        if (s.owner && (!uid || !db)) writeLocal(s.owner, answered, s.marked);
        return { ...s, answered };
      });
      if (uid && db) {
        setDoc(
          doc(db, COLLECTION, uid),
          {
            userId: uid,
            answeredQuestions: { [questionId]: rec },
            lastUpdated: new Date().toISOString(),
          },
          { merge: true },
        ).catch((err) => console.error("Couldn't save answer:", err));
      }
    },
    [uid],
  );

  const toggleMark = useCallback(
    (questionId: string) => {
      const adding = !markedRef.current.has(questionId);
      setState((s) => {
        const marked = new Set(s.marked);
        if (adding) marked.add(questionId);
        else marked.delete(questionId);
        if (s.owner && (!uid || !db)) writeLocal(s.owner, s.answered, marked);
        return { ...s, marked };
      });
      if (uid && db) {
        setDoc(
          doc(db, COLLECTION, uid),
          {
            userId: uid,
            markedQuestions: adding
              ? arrayUnion(questionId)
              : arrayRemove(questionId),
            lastUpdated: new Date().toISOString(),
          },
          { merge: true },
        ).catch((err) => console.error("Couldn't save bookmark:", err));
      }
    },
    [uid],
  );

  return {
    answered: state.answered,
    marked: state.marked,
    /** True once the first real data for this identity has arrived. */
    settled,
    /** Signed in and connected to the server (not just the offline cache). */
    live,
    signedIn: !!uid,
    recordAnswer,
    toggleMark,
  };
}
