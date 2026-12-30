import { db, doc, getDoc, isSafeIdSegment } from "@/lib/firebase-server";
import { loadWeek } from "@/lib/progress/load";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

// Always current, never stored by a cache or a search engine, and the private
// address is not passed on to sites linked from here.
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Weekly progress",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const weekday = (key: string) =>
  new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`));
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default async function ParentPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!db || !isSafeIdSegment(token)) notFound();
  const link = await getDoc(doc(db, "parentLinks", token));
  if (!link.exists()) notFound();
  const progress = await loadWeek(link.data().userId);
  if (!progress) notFound();

  const { name, week } = progress;
  const max = Math.max(1, ...week.days.map((d) => d.count));
  const facts: [string, string][] = [
    ["Days practiced", `${week.activeDays} of 7`],
    ["Correct answers", week.accuracy === null ? "None yet this week" : `${week.accuracy}%`],
    ["Practice streak", week.streak ? plural(week.streak, "day") : "Not started"],
    ["Topic to work on", week.weakest?.domain ?? "Not enough answers yet"],
  ];
  if (week.daysToTest !== null) {
    facts.push(["Next test", week.daysToTest === 0 ? "Today" : `In ${plural(week.daysToTest, "day")}`]);
  }

  return (
    <div className="min-h-dvh bg-[#f5f5f7]">
      <main className="mx-auto w-full max-w-[600px] px-5 pb-20 pt-14 font-sans text-[#121212] antialiased sm:pt-20">
        <h1 className="text-[clamp(2.375rem,1.6rem+3.2vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
          {name ? `${name}’s week` : "This week"}
        </h1>

        <section className="mt-9 rounded-[28px] bg-white p-6 sm:p-8">
          <p className="flex items-baseline gap-2.5">
            <span className="text-[4rem] font-semibold leading-none tracking-[-0.045em] tabular-nums">{week.answered}</span>
            <span className="text-[1.1875rem] tracking-[-0.012em] text-[#6e6e76]">
              {week.answered === 1 ? "question" : "questions"} answered
            </span>
          </p>
          <p className="mt-3 text-[17px] text-[#6e6e76]">{week.answeredBefore} the week before</p>
          <ol className="mt-10 flex items-end gap-2 sm:gap-3" aria-label="Questions answered each day">
            {week.days.map((d) => (
              <li key={d.key} className="flex flex-1 flex-col items-center gap-2.5">
                <span className="text-[15px] font-medium tabular-nums" style={{ color: d.count ? undefined : "#6e6e76" }}>
                  {d.count}
                </span>
                <span
                  aria-hidden="true"
                  className="w-full rounded-[10px]"
                  style={{ height: d.count ? `${Math.max(20, (d.count / max) * 140)}px` : "6px", background: d.count ? "#3784f4" : "#e8e8ed" }}
                />
                <span className="text-[13px] text-[#6e6e76]">{weekday(d.key)}</span>
              </li>
            ))}
          </ol>
        </section>

        <dl className="mt-4 rounded-[28px] bg-white px-6 py-2 sm:px-8">
          {facts.map(([label, value]) => (
            <div key={label} className="flex min-h-[3.75rem] items-center justify-between gap-6 border-t border-black/[0.08] py-3 text-[17px] tracking-[-0.015em] first:border-t-0">
              <dt>{label}</dt>
              <dd className="text-right text-[#6e6e76]">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 px-6 text-[15px] leading-[1.47] text-[#6e6e76] sm:px-8">
          {name ?? "Your student"} shared this private Mori Prep page with you and can turn it off at
          any time.
        </p>
      </main>
    </div>
  );
}
