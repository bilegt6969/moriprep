import { auth } from "@/lib/firebase";
import type { MockAnswers, MockResult, SavedMockResult } from "./types";

async function authHeader(): Promise<Record<string, string>> {
  const token = await auth?.currentUser?.getIdToken().catch(() => null);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function gradeAttempt(attempt: {
  testId: string;
  attemptId: string;
  answers: MockAnswers;
}): Promise<{ result: MockResult; saved: boolean }> {
  const res = await fetch("/api/mock/grade", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeader()) },
    body: JSON.stringify(attempt),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error || "Couldn't mark your answers.");
  return data;
}

export async function getMockResults(): Promise<SavedMockResult[]> {
  const headers = await authHeader();
  if (!headers.Authorization) return [];
  const res = await fetch("/api/mock/results", { headers });
  if (!res.ok) throw new Error("Couldn't load your scores.");
  return res.json();
}

/* Storage can be blocked (private mode), so every access is guarded. */
export function readStored<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}
export function store(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
