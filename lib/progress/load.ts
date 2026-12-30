import { collection, db, doc, getDoc, getDocs, query, where } from "@/lib/firebase-server";
import { firstName, summarizeWeek, type AnswerRecord, type WeekSummary } from "./summary";

/** Server only: one student's own summary. Callers must have checked access. */
export async function loadWeek(
  uid: string,
  now: Date = new Date(),
): Promise<{ name: string | null; week: WeekSummary } | null> {
  if (!db) return null;
  const [profile, answers] = await Promise.all([
    getDoc(doc(db, "users", uid)),
    getDocs(query(collection(db, "userAnswers"), where("userId", "==", uid))),
  ]);
  const data = (profile.exists() ? profile.data() : {}) as Record<string, unknown>;
  return {
    name: firstName(data.name),
    week: summarizeWeek(
      answers.docs.map((d) => d.data() as AnswerRecord),
      data.satTestDates,
      now,
    ),
  };
}
