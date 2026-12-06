"use client";

import {
  displayDomain,
  LESSONS,
  lessonForSkill,
  practiceHref,
  readDoneLessons,
  SKILL_MAP,
  type LessonSection,
} from "@/lib/lessons";
import { HUES, MpHero, MpPage, MpSection, MpSegmented, Rise } from "components/mp/kit";
import { ArrowRight, BookOpen, Check, Zap } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

type Breakdown = { domains: Record<string, { total: number; skills: Record<string, number> }> };

const API: Record<LessonSection, string> = {
  rw: "/api/questions?breakdown=true",
  math: "/api/questions?test=Math&breakdown=true",
};

function useCounts(section: LessonSection) {
  const [data, setData] = useState<Breakdown | null>(null);
  useEffect(() => {
    let off = false;
    fetch(API[section])
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => !off && j?.domains && setData(j))
      .catch(() => {
        // Counts are decoration; the list works without them.
      });
    return () => {
      off = true;
    };
  }, [section]);
  return data;
}

export default function LessonsPage() {
  const [section, setSection] = useState<LessonSection>("rw");
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => setDone(readDoneLessons()), []);
  const counts = useCounts(section);
  const hue = section === "rw" ? HUES.green : HUES.blue;
  const featured = LESSONS[0]!;
  const featuredDone = done.includes(featured.slug);

  return (
    <MpPage>
      <MpHero
        eyebrow="Lessons"
        hue="purple"
        title="Learn the rule. Then practice it."
        lede="Short, hands-on lessons for each SAT skill. Every skill links straight to real questions in Question Rush."
        art="/character/student.png"
        artAlt=""
      />

      <Rise>
        <Link
          href={`/lessons/${featured.slug}`}
          className="mp-card mp-press group grid gap-6 outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)] md:grid-cols-[1fr_auto] md:items-end"
        >
          <div className="min-w-0">
            <p className="mp-eyebrow mb-3" style={{ color: HUES.green.c }}>
              {featuredDone ? "Completed" : "Start here"} · {displayDomain(featured.domain)}
            </p>
            <p className="mp-h2">{featured.title}</p>
            <p className="mt-2 max-w-[34rem] text-[15px] leading-snug text-[var(--mp-muted)]">{featured.summary}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="mp-chip bg-white">{featured.minutes} min</span>
              <span className="mp-chip bg-white">{featured.parts.length - 1} interactive parts</span>
            </div>
          </div>
          <span className="mp-btn mp-btn--ink self-start md:self-end">
            {featuredDone ? "Review lesson" : "Start lesson"}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </Rise>

      <MpSection
        title="Every skill"
        sub="Lessons are being written skill by skill. Until one is ready, jump straight into practice."
        action={
          <MpSegmented
            label="Section"
            value={section}
            onChange={setSection}
            options={[
              { value: "rw", label: "Reading & Writing" },
              { value: "math", label: "Math" },
            ]}
          />
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          {SKILL_MAP[section].map(({ domain, skills }) => {
            const dc = counts?.domains[domain];
            return (
              <div key={domain} className="mp-card !p-0 overflow-hidden">
                <div className="flex items-baseline justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
                  <p className="mp-h3">{displayDomain(domain)}</p>
                  {dc && <span className="mp-num text-[13px] text-[var(--mp-muted)]">{dc.total} questions</span>}
                </div>
                <ul>
                  {skills.map((skill) => {
                    const lesson = lessonForSkill(skill);
                    const n = dc?.skills[skill];
                    const href = lesson ? `/lessons/${lesson.slug}` : practiceHref(section, domain, skill);
                    const isDone = lesson && done.includes(lesson.slug);
                    return (
                      <li key={skill} className="border-t border-black/[0.05]">
                        <Link
                          href={href}
                          className="group flex items-center gap-3 px-5 py-3.5 outline-none transition-colors hover:bg-white/60 focus-visible:bg-white sm:px-6"
                        >
                          <span
                            aria-hidden="true"
                            className="grid size-7 shrink-0 place-items-center rounded-lg"
                            style={
                              lesson
                                ? isDone
                                  ? { background: hue.c, color: "#fff" }
                                  : { background: hue.t, color: hue.c }
                                : { background: "#fff", color: "var(--mp-muted)" }
                            }
                          >
                            {isDone ? (
                              <Check className="size-3.5" strokeWidth={3} />
                            ) : lesson ? (
                              <BookOpen className="size-3.5" />
                            ) : (
                              <Zap className="size-3.5" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[14.5px] font-medium leading-snug text-[var(--mp-ink)]">
                              {skill}
                            </span>
                            <span className="block text-[12.5px] text-[var(--mp-muted)]">
                              {lesson
                                ? `${isDone ? "Done" : "Lesson"} · ${lesson.minutes} min`
                                : `Practice${n ? ` · ${n} questions` : ""} · lesson soon`}
                            </span>
                          </span>
                          <ArrowRight
                            aria-hidden="true"
                            className="size-4 shrink-0 text-[var(--mp-muted)] transition-transform group-hover:translate-x-0.5"
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </MpSection>
    </MpPage>
  );
}
