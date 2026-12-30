"use client";

import { useAuthUid } from "@/hooks/use-auth-uid";
import { auth } from "@/lib/firebase";
import { useEffect, useState } from "react";

const BUTTON =
  "h-10 px-5 bg-white border border-gray-200 hover:bg-gray-50 active:scale-[0.96] rounded-lg text-[14px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.04)] disabled:opacity-50 transition-[background-color,transform] duration-150";

async function call<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = await auth?.currentUser?.getIdToken();
  if (!token) throw new Error("Not signed in");
  const res = await fetch(path, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error("Request failed");
  return res.json();
}

/** Loads one value for the signed-in student and saves changes to it. */
function useSetting<T>(path: string) {
  const { uid } = useAuthUid();
  const [value, setValue] = useState<T | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    call<T>(path)
      .then((v) => active && setValue(v))
      .catch(() => active && setError("Couldn't load this setting. Refresh the page to try again."))
      .finally(() => active && setBusy(false));
    return () => {
      active = false;
    };
  }, [uid, path]);

  const save = async (method: string, body?: unknown) => {
    setBusy(true);
    setError(null);
    try {
      setValue(await call<T>(path, method, body));
    } catch {
      setError("Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return { value, busy, error, save };
}

const ErrorLine = ({ text }: { text: string | null }) =>
  text ? <p role="alert" className="mt-2 text-[13px] text-red-600">{text}</p> : null;

function Switch({
  label,
  on,
  disabled,
  onChange,
}: {
  label: string;
  on: boolean;
  disabled: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="group flex min-h-11 w-full items-center justify-between gap-6 text-left text-[15px] font-medium text-[#111827] outline-none disabled:opacity-50"
    >
      {label}
      <span
        aria-hidden="true"
        className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200 group-focus-visible:ring-2 group-focus-visible:ring-[#3784f4] group-focus-visible:ring-offset-2 ${on ? "bg-[#2fbf71]" : "bg-[#e9e9eb]"}`}
      >
        <span
          className={`absolute left-[2px] top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.15)] transition-[transform,width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${on ? "translate-x-5 group-active:translate-x-4" : ""} group-active:w-[31px]`}
        />
      </span>
    </button>
  );
}

export function WeeklyEmailSetting() {
  const { value, busy, error, save } = useSetting<{ weekly: boolean }>("/api/user/email-preferences");
  return (
    <div className="max-w-md">
      <Switch
        label="Email me every Sunday"
        on={value?.weekly ?? false}
        disabled={busy || !value}
        onChange={(weekly) => save("POST", { weekly })}
      />
      <ErrorLine text={error} />
    </div>
  );
}

export function ParentLinkSetting() {
  const { value, busy, error, save } = useSetting<{ token: string | null }>("/api/user/parent-link");
  const [copied, setCopied] = useState(false);
  const url = value?.token ? `${window.location.origin}/p/${value.token}` : null;

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The address is on screen and can be selected by hand.
    }
  };

  return (
    <div className="max-w-md">
      <Switch label="Share with a parent" on={!!url} disabled={busy || !value} onChange={(on) => save(on ? "POST" : "DELETE")} />
      {url && (
        <div className="mt-2 flex gap-2">
          <input
            readOnly
            aria-label="Parent link"
            value={url}
            onFocus={(e) => e.target.select()}
            className="h-10 min-w-0 flex-1 rounded-lg bg-gray-100 px-3.5 text-[14px] text-[#111827] outline-none focus-visible:ring-2 focus-visible:ring-[#3784f4]"
          />
          <button type="button" onClick={copy} className={BUTTON}>
            <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      )}
      <p className="mt-2 text-[13px] leading-[1.5] text-gray-500">
        Anyone with the link sees your first name, questions per day, share correct, streak, weakest
        topic and days until your test. Turning it off stops the link.
      </p>
      <ErrorLine text={error} />
    </div>
  );
}
