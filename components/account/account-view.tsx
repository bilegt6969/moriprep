"use client";

import { ParentLinkSetting, WeeklyEmailSetting } from "@/components/account/sharing-settings";
import { MpDialog } from "@/components/mp/dialog";
import { MpBar, MpEmpty, isMathDomain } from "@/components/mp/kit";
import Link from "next/link";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

type FieldId = "name" | "email" | "school" | "graduationYear" | "bestTotalScore" | "goalScore";

export interface AccountViewProps {
  name: string | null;
  email: string | null;
  photoURL: string | null;
  joined: string | null;
  uploadingPhoto: boolean;
  onPhoto: (file: File) => void;
  profile: {
    school?: string | null;
    role?: string | null;
    graduationYear?: string | number | null;
    bestTotalScore?: number | null;
    goalScore?: number | null;
  };
  streak: { currentStreak: number; longestStreak: number } | null;
  domains: { domain: string; accuracy: number; totalTime: number; questionsAnswered: number }[];
  sessions: { startTime: string | number; questionsAttempted: number; duration: number }[];
  /** Each saves one value and throws an Error whose message can be shown. */
  onSave: Record<FieldId | "role", (value: string) => Promise<void>>;
  onLogout: () => void;
  onDownload: () => Promise<void>;
  onDelete: () => Promise<void>;
}

const ROLES = ["Student", "Parent", "Tutor", "Teacher"];
const TABS = [
  { value: "account", label: "Account", body: "Your details and SAT scores." },
  { value: "progress", label: "Progress", body: "Your streak, topics and last sessions." },
  { value: "privacy", label: "Privacy", body: "What you share, and your data." },
  { value: "help", label: "Help", body: "Answers, and how to reach us." },
] as const;
type Tab = (typeof TABS)[number]["value"];

const mailto = (subject: string, body: string) =>
  `mailto:support@moriprep.xyz?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

const minutes = (ms: number) => `${Math.round(ms / 60000)} min`;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-4 text-[18px] font-medium tracking-[-0.02em]">{title}</h2>
      <div className="mp-list">{children}</div>
    </section>
  );
}

const FOCUS = "rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]";
const ACTION = `${FOCUS} -mx-2 min-h-11 shrink-0 px-2 text-[15px] font-medium text-[#1d5fc7] hover:underline disabled:opacity-50`;

/** Label, value and what you can do about it. */
function Detail({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  return (
    <div className="flex items-center gap-4 py-2.5">
      <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
        <p className="text-[15px] text-[var(--mp-muted)] sm:w-44 sm:shrink-0">{label}</p>
        <p className="min-w-0 text-[16px] tracking-[-0.012em] [overflow-wrap:anywhere]">
          {value || <span className="text-[var(--mp-muted)]">Not set</span>}
        </p>
      </div>
      <button type="button" onClick={onEdit} aria-label={`${value ? "Edit" : "Add"} ${label.toLowerCase()}`} className={ACTION}>
        {value ? "Edit" : "Add"}
      </button>
    </div>
  );
}

/** A plain link in a list, with an optional line under it. */
function ListLink({ href, label, note }: { href: string; label: string; note?: string }) {
  const Tag = href.startsWith("mailto:") ? "a" : Link;
  return (
    <div>
      <Tag href={href} className={`group flex min-h-[60px] items-center justify-between gap-4 py-3 ${FOCUS}`}>
        <span>
          <span className="block text-[16px] font-medium tracking-[-0.012em] group-hover:underline">{label}</span>
          {note && <span className="block text-[14.5px] text-[var(--mp-muted)]">{note}</span>}
        </span>
        <span aria-hidden="true" className="text-[var(--mp-muted)] transition-transform duration-200 group-hover:translate-x-0.5">
          →
        </span>
      </Tag>
    </div>
  );
}

const ErrorText = ({ id, children }: { id?: string; children: ReactNode }) => (
  <p id={id} role="alert" className="mt-2 px-1 text-[14px] font-medium leading-snug text-[#b42318]">
    {children}
  </p>
);

const message = (error: unknown, fallback: string) => (error instanceof Error && error.message) || fallback;

/** One value, one button. Mounted fresh each time its sheet opens. */
function FieldForm({
  field,
  initial,
  busy,
  setBusy,
  onSave,
  onDone,
}: {
  field: FieldId;
  initial: string;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onSave: (value: string) => Promise<void>;
  onDone: () => void;
}) {
  const f = FIELDS[field];
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await onSave(value);
      onDone();
    } catch (err) {
      setError(message(err, "Couldn't save. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <p className="mp-lede !text-[15.5px]">{f.help}</p>
      <input
        aria-label={f.title}
        aria-invalid={!!error}
        aria-describedby={error ? "field-error" : undefined}
        type={f.type ?? "text"}
        inputMode={f.inputMode}
        autoComplete={f.autoComplete ?? "off"}
        autoCapitalize={field === "email" ? "none" : undefined}
        spellCheck={false}
        maxLength={f.maxLength}
        placeholder={f.placeholder}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          if (error) setError("");
        }}
        className="mp-field mt-5"
      />
      {error && <ErrorText id="field-error">{error}</ErrorText>}
      <button type="submit" disabled={busy} className="mp-btn mp-btn--ink mp-btn--lg mp-press mt-4">
        {busy ? "Saving…" : field === "email" ? "Send link" : "Save"}
      </button>
    </form>
  );
}

const FIELDS: Record<
  FieldId,
  {
    title: string;
    help: string;
    placeholder: string;
    type?: string;
    inputMode?: "numeric" | "email";
    autoComplete?: string;
    maxLength?: number;
  }
> = {
  name: {
    title: "Your name",
    help: "Shown on the leaderboard and on your account.",
    placeholder: "Name",
    autoComplete: "name",
    maxLength: 60,
  },
  email: {
    title: "Change email",
    help: "We'll send a link to the new address. Your email changes once you open it.",
    placeholder: "Email",
    type: "email",
    inputMode: "email",
    autoComplete: "email",
  },
  school: {
    title: "Your school",
    help: "The school you go to now.",
    placeholder: "School",
    autoComplete: "organization",
    maxLength: 120,
  },
  graduationYear: {
    title: "Graduation year",
    help: "The year you finish school.",
    placeholder: "Year",
    inputMode: "numeric",
    maxLength: 4,
  },
  bestTotalScore: {
    title: "Best score",
    help: "Your best SAT total so far, from 400 to 1600. Leave it empty to clear it.",
    placeholder: "SAT total",
    inputMode: "numeric",
    maxLength: 4,
  },
  goalScore: {
    title: "Target score",
    help: "The SAT total you're aiming for, from 400 to 1600. Leave it empty to clear it.",
    placeholder: "SAT total",
    inputMode: "numeric",
    maxLength: 4,
  },
};

function RoleForm({
  current,
  busy,
  setBusy,
  onSave,
  onDone,
}: {
  current: string;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onSave: (value: string) => Promise<void>;
  onDone: () => void;
}) {
  const [picked, setPicked] = useState(current);
  const [error, setError] = useState("");
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await onSave(picked);
      onDone();
    } catch (err) {
      setError(message(err, "Couldn't save. Try again."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="mt-2 flex flex-col gap-2" role="group" aria-label="Your role">
        {ROLES.map((role) => (
          <button
            key={role}
            type="button"
            aria-pressed={picked === role}
            onClick={() => setPicked(role)}
            className="mp-choice mp-press"
          >
            {role}
          </button>
        ))}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <button
        type="button"
        onClick={save}
        disabled={busy || !picked}
        className="mp-btn mp-btn--ink mp-btn--lg mp-press mt-4"
      >
        {busy ? "Saving…" : "Save"}
      </button>
    </>
  );
}

function DeleteForm({
  busy,
  setBusy,
  onDelete,
}: {
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onDelete: () => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onDelete();
    } catch (err) {
      setError(message(err, "Couldn't delete your account. Try again."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit}>
      <p className="mp-lede !text-[15.5px]">
        This deletes your account and all your practice history. It can&apos;t be undone. Type{" "}
        <strong className="font-semibold text-[var(--mp-ink)]">DELETE</strong> to confirm.
      </p>
      <input
        aria-label="Type DELETE to confirm"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="DELETE"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="mp-field mt-5"
      />
      {error && <ErrorText>{error}</ErrorText>}
      <button
        type="submit"
        disabled={busy || text.trim().toUpperCase() !== "DELETE"}
        className="mp-btn mp-btn--danger mp-btn--lg mp-press mt-4"
      >
        {busy ? "Deleting…" : "Delete account"}
      </button>
    </form>
  );
}

export function AccountView(props: AccountViewProps) {
  const { name, email, photoURL, joined, uploadingPhoto, profile, streak, domains, sessions, onSave } = props;
  const [tab, setTab] = useState<Tab>("account");
  const [open, setOpen] = useState(false);
  // Kept while the sheet closes, so its content doesn't vanish mid-animation.
  const [sheet, setSheet] = useState<FieldId | "role" | "delete">("name");
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const show = (id: typeof sheet) => {
    setSheet(id);
    setOpen(true);
  };
  const close = () => setOpen(false);

  const role = profile.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : "";
  const year = String(profile.graduationYear ?? "");
  const current: Record<FieldId, string> = {
    name: name ?? "",
    email: "",
    school: profile.school ?? "",
    graduationYear: /^\d{4}$/.test(year) ? year : "",
    bestTotalScore: profile.bestTotalScore ? String(profile.bestTotalScore) : "",
    goalScore: profile.goalScore ? String(profile.goalScore) : "",
  };
  const field = (id: FieldId, label: string, value: string) => (
    <Detail label={label} value={value} onEdit={() => show(id)} />
  );
  const section = TABS.find((t) => t.value === tab)!;
  const title = sheet === "role" ? "Your role" : sheet === "delete" ? "Delete account?" : FIELDS[sheet].title;

  const avatar = (
    <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--mp-blue)] text-[18px] font-semibold text-white">
      {photoURL ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoURL} alt="" width={48} height={48} className="h-full w-full object-cover" />
      ) : (
        (name || email || "?").substring(0, 1).toUpperCase()
      )}
    </span>
  );

  return (
    <div className="mp grid w-full gap-8 font-sans antialiased min-[56.25rem]:grid-cols-[220px_minmax(0,1fr)] min-[56.25rem]:gap-20">
      <aside className="min-w-0 min-[56.25rem]:sticky min-[56.25rem]:top-28 min-[56.25rem]:self-start">
        <div className="flex items-center gap-3">
          {avatar}
          <div className="min-w-0">
            <p className="truncate text-[16px] font-medium tracking-[-0.012em]">{name || "Your account"}</p>
            {joined && <p className="text-[14px] text-[var(--mp-muted)]">Joined {joined}</p>}
          </div>
        </div>
        <nav
          aria-label="Account sections"
          className="mt-6 flex gap-5 border-b border-[var(--mp-line)] min-[56.25rem]:mt-8 min-[56.25rem]:flex-col min-[56.25rem]:gap-0 min-[56.25rem]:border-0"
        >
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              aria-current={tab === t.value ? "page" : undefined}
              onClick={() => setTab(t.value)}
              className={`${FOCUS} -mb-px min-h-11 border-b-2 border-transparent text-left text-[15px] text-[var(--mp-muted)] transition-colors hover:text-[var(--mp-ink)] aria-[current=page]:border-[var(--mp-ink)] aria-[current=page]:font-medium aria-[current=page]:text-[var(--mp-ink)] min-[56.25rem]:mb-0 min-[56.25rem]:min-h-9 min-[56.25rem]:border-0`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </aside>

      <div className="min-w-0">
        <h1 className="mp-title">{section.label}</h1>
        <p className="mt-2 text-[16px] text-[var(--mp-muted)]">{section.body}</p>

        {tab === "account" && (
          <>
            <Section title="Profile">
              <div className="flex items-center gap-4 py-3">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <p className="text-[15px] text-[var(--mp-muted)] sm:w-44 sm:shrink-0">Photo</p>
                  {avatar}
                </div>
                <button type="button" disabled={uploadingPhoto} onClick={() => file.current?.click()} className={ACTION}>
                  {uploadingPhoto ? "Saving…" : "Change photo"}
                </button>
                <input
                  ref={file}
                  type="file"
                  accept="image/*"
                  aria-label="Profile photo"
                  tabIndex={-1}
                  className="hidden"
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    e.target.value = "";
                    if (picked) props.onPhoto(picked);
                  }}
                />
              </div>
              {field("name", "Name", name ?? "")}
              {field("email", "Email", email ?? "")}
              {field("school", "School", profile.school ?? "")}
              <Detail label="Role" value={role} onEdit={() => show("role")} />
              {field("graduationYear", "Graduation year", year)}
            </Section>
            <Section title="SAT">
              {field("bestTotalScore", "Best score", current.bestTotalScore)}
              {field("goalScore", "Target score", current.goalScore)}
            </Section>
            <button type="button" onClick={props.onLogout} className="mp-btn mp-btn--soft mp-press mt-10">
              Log out
            </button>
          </>
        )}

        {tab === "progress" && (
          <>
            <div className="mt-10 grid grid-cols-2 gap-4">
              {[
                ["Streak now", streak?.currentStreak ?? 0, "#c2410c"] as const,
                ["Longest streak", streak?.longestStreak ?? 0, "#17864b"] as const,
              ].map(([label, days, color]) => (
                <div key={label} className="rounded-[12px] bg-[var(--mp-panel)] p-5 sm:p-6">
                  <p className="text-[14px] font-medium" style={{ color }}>
                    {label}
                  </p>
                  <p className="mt-6 flex items-baseline gap-1.5">
                    <span className="mp-num text-[44px]">{days}</span>
                    <span className="text-[15px] text-[var(--mp-muted)]">{days === 1 ? "day" : "days"}</span>
                  </p>
                </div>
              ))}
            </div>
            {domains.length === 0 && sessions.length === 0 && (
              <div className="mt-4 rounded-[12px] bg-[var(--mp-panel)]">
                <MpEmpty
                  art="/character/yoga-horse.png"
                  title="It's quiet in here."
                  body="Answer a few questions and your progress shows up."
                  action={
                    <Link href="/question-rush" className="mp-btn mp-btn--ink mp-press">
                      Start practicing
                    </Link>
                  }
                />
              </div>
            )}
            {domains.length > 0 && (
              <Section title="Topics">
                {domains.slice(0, 5).map((d) => {
                  const accuracy = Math.round(d.accuracy);
                  return (
                    <div key={d.domain} className="gap-6 py-4 sm:flex sm:items-center">
                      <div className="min-w-0 flex-1">
                        <p className="text-[16px] font-medium tracking-[-0.012em]">{d.domain}</p>
                        <p className="text-[14.5px] text-[var(--mp-muted)]">
                          {d.questionsAnswered} {d.questionsAnswered === 1 ? "question" : "questions"} · {minutes(d.totalTime)}
                        </p>
                      </div>
                      <div className="mt-2.5 flex items-center gap-4 sm:mt-0 sm:w-64">
                        <MpBar className="flex-1" value={accuracy / 100} hue={isMathDomain(d.domain) ? "blue" : "green"} />
                        <p className="w-20 shrink-0 text-right text-[15px] tabular-nums">{accuracy}% right</p>
                      </div>
                    </div>
                  );
                })}
              </Section>
            )}
            {sessions.length > 0 && (
              <Section title="Last sessions">
                {sessions.map((s, i) => (
                  <div key={i} className="flex items-baseline gap-4 py-4 text-[15px] text-[var(--mp-muted)]">
                    <p className="flex-1 text-[16px] font-medium tracking-[-0.012em] text-[var(--mp-ink)]">
                      {new Date(s.startTime).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                    <p className="tabular-nums">
                      {s.questionsAttempted} {s.questionsAttempted === 1 ? "question" : "questions"}
                    </p>
                    <p className="w-16 text-right tabular-nums">{minutes(s.duration)}</p>
                  </div>
                ))}
              </Section>
            )}
          </>
        )}

        {tab === "privacy" && (
          <>
            <Section title="Sharing">
              <div className="py-4">
                <WeeklyEmailSetting />
                <p className="mt-1 max-w-[52ch] text-[14.5px] leading-snug text-[var(--mp-muted)]">
                  Questions done, weakest topic and days until your test.
                </p>
              </div>
              <div className="py-4">
                <ParentLinkSetting />
              </div>
            </Section>
            <Section title="Your data">
              <div className="flex items-center gap-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] font-medium tracking-[-0.012em]">Your practice and progress</p>
                  <p className="text-[14.5px] text-[var(--mp-muted)]">Save a copy to your computer or phone.</p>
                </div>
                <button
                  type="button"
                  disabled={downloading}
                  className={ACTION}
                  onClick={async () => {
                    setDownloading(true);
                    await props.onDownload();
                    setDownloading(false);
                  }}
                >
                  Download
                </button>
              </div>
              <ListLink label="Privacy policy" href="/privacy" />
              <ListLink label="Cookie settings" href="/cookie-settings" />
            </Section>
            <Section title="Delete account">
              <div className="flex items-center gap-4 py-3">
                <p className="min-w-0 flex-1 text-[15px] text-[var(--mp-muted)]">
                  Removes your account and all your practice history.
                </p>
                <button type="button" onClick={() => show("delete")} className={`${ACTION} !text-[#b42318]`}>
                  Delete account
                </button>
              </div>
            </Section>
          </>
        )}

        {tab === "help" && (
          <div className="mp-list mt-10">
            <ListLink label="Common questions" href="/#faq" />
            <ListLink label="Contact us" note="support@moriprep.xyz" href="mailto:support@moriprep.xyz" />
            <ListLink
              label="Report a bug"
              note="Tell us what went wrong."
              href={mailto(
                "Bug Report - Mori Prep",
                "Please describe the bug you encountered:\n\nSteps to reproduce:\n\nExpected behavior:\n\nActual behavior:\n\n",
              )}
            />
            <ListLink
              label="Suggest a feature"
              note="What would help you study?"
              href={mailto(
                "Feature Request - Mori Prep",
                "Please describe the feature you'd like to see:\n\nWhy would this feature be useful?\n\n",
              )}
            />
          </div>
        )}
      </div>

      <MpDialog open={open} onClose={close} title={title} busy={busy}>
        {sheet === "delete" ? (
          <DeleteForm busy={busy} setBusy={setBusy} onDelete={props.onDelete} />
        ) : sheet === "role" ? (
          <RoleForm current={role} busy={busy} setBusy={setBusy} onSave={onSave.role} onDone={close} />
        ) : (
          <FieldForm
            key={sheet}
            field={sheet}
            initial={current[sheet]}
            busy={busy}
            setBusy={setBusy}
            onSave={onSave[sheet]}
            onDone={close}
          />
        )}
      </MpDialog>
    </div>
  );
}
