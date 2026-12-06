"use client";

import type { IeltsAudio } from "@/types/ielts";
import { HUES, MpBar } from "components/mp/kit";
import { Headphones, Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type Status = "idle" | "playing" | "paused" | "done";

/**
 * Plays a section's recording. Until a recording exists, the script is read
 * aloud with the browser's speech engine (one voice per speaker), which is
 * fine for trying the flow but is not exam-quality audio.
 */
export function ListeningPlayer({
  audio,
  revealTranscript,
}: {
  audio: IeltsAudio;
  revealTranscript: boolean;
}) {
  if (audio.src) {
    return (
      <div className="mp-card">
        <PlayerHeading note="In the real test you hear each recording once." />
        <audio
          controls
          preload="metadata"
          src={audio.src}
          className="mt-4 w-full"
        >
          Your browser cannot play this recording.
        </audio>
      </div>
    );
  }
  return (
    <SpeechPlayer
      script={audio.script ?? []}
      revealTranscript={revealTranscript}
    />
  );
}

function PlayerHeading({ note }: { note: string }) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px]"
        style={{ background: HUES.purple.t, color: HUES.purple.c }}
      >
        <Headphones className="h-[18px] w-[18px]" strokeWidth={2.2} />
      </span>
      <div className="min-w-0">
        <p className="mp-h3">Recording</p>
        <p className="mt-0.5 text-[13px] text-[var(--mp-muted)]">{note}</p>
      </div>
    </div>
  );
}

function SpeechPlayer({
  script,
  revealTranscript,
}: {
  script: NonNullable<IeltsAudio["script"]>;
  revealTranscript: boolean;
}) {
  const [supported, setSupported] = useState(true);
  const [status, setStatus] = useState<Status>("idle");
  const [line, setLine] = useState(0);
  const statusRef = useRef<Status>("idle");
  // Bumped on every fresh start, so a cancelled line's late "end" event
  // can't start a second chain of lines.
  const runRef = useRef(0);
  const voicesRef = useRef<Map<string, SpeechSynthesisVoice | undefined>>(
    new Map(),
  );

  const setBoth = (s: Status) => {
    statusRef.current = s;
    setStatus(s);
  };

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }
    const pickVoices = () => {
      const english = window.speechSynthesis
        .getVoices()
        .filter((v) => /^en[-_](GB|AU|NZ|IE|US|CA)/i.test(v.lang));
      const pool = [
        ...english.filter((v) => /GB/i.test(v.lang)),
        ...english.filter((v) => !/GB/i.test(v.lang)),
      ];
      const speakers = [...new Set(script.map((l) => l.speaker))];
      voicesRef.current = new Map(
        speakers.map((s, i) => [s, pool[i % Math.max(pool.length, 1)]]),
      );
    };
    pickVoices();
    window.speechSynthesis.addEventListener("voiceschanged", pickVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pickVoices);
      runRef.current += 1;
      window.speechSynthesis.cancel();
    };
  }, [script]);

  const speakFrom = useCallback(
    (i: number, run: number) => {
      if (run !== runRef.current) return;
      if (i >= script.length) {
        setBoth("done");
        return;
      }
      setLine(i);
      const { speaker, text } = script[i];
      const u = new SpeechSynthesisUtterance(text);
      const voice = voicesRef.current.get(speaker);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? "en-GB";
      u.rate = 0.95;
      // Without a second voice, a lower pitch still tells speakers apart.
      const speakers = [...voicesRef.current.keys()];
      if (
        speakers.indexOf(speaker) % 2 === 1 &&
        new Set(voicesRef.current.values()).size < 2
      )
        u.pitch = 0.8;
      u.onend = () => {
        if (statusRef.current === "playing") speakFrom(i + 1, run);
      };
      window.speechSynthesis.speak(u);
    },
    [script],
  );

  const play = () => {
    const synth = window.speechSynthesis;
    if (status === "paused") {
      synth.resume();
      setBoth("playing");
      return;
    }
    synth.cancel();
    setBoth("playing");
    speakFrom(status === "done" ? 0 : line, ++runRef.current);
  };

  const pause = () => {
    window.speechSynthesis.pause();
    setBoth("paused");
  };

  const restart = () => {
    runRef.current += 1;
    window.speechSynthesis.cancel();
    setBoth("idle");
    setLine(0);
  };

  const progress = script.length
    ? status === "done"
      ? 1
      : line / script.length
    : 0;

  return (
    <div className="mp-card">
      <PlayerHeading note="Read aloud by your browser until the studio recording is added. Listen once, as in the real test." />

      {supported ? (
        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={status === "playing" ? pause : play}
            className="mp-btn mp-btn--ink mp-btn--sm mp-press min-w-[7.5rem]"
          >
            {status === "playing" ? (
              <>
                <Pause className="h-4 w-4" /> Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />{" "}
                {status === "paused"
                  ? "Resume"
                  : status === "done"
                    ? "Play again"
                    : "Play"}
              </>
            )}
          </button>
          <div className="min-w-0 flex-1">
            <MpBar value={progress} hue="purple" label="Recording progress" />
            <p className="mt-1.5 text-[12px] tabular-nums text-[var(--mp-muted)]">
              {status === "idle"
                ? "Ready"
                : status === "done"
                  ? "Finished"
                  : `Line ${line + 1} of ${script.length}`}
            </p>
          </div>
          {status !== "idle" && (
            <button
              type="button"
              onClick={restart}
              aria-label="Start the recording over"
              className="mp-press grid h-9 w-9 place-items-center rounded-full text-[var(--mp-muted)] [@media(hover:hover)]:hover:bg-[var(--mp-panel)]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <p className="mt-4 text-[14px] text-[var(--mp-muted)]">
          This browser can&apos;t read the recording aloud. Try Chrome, Edge or
          Safari.
        </p>
      )}

      {revealTranscript && (
        <details className="mt-5 rounded-2xl bg-[var(--mp-panel)] px-4 py-3">
          <summary className="cursor-pointer text-[14px] font-semibold">
            Transcript
          </summary>
          <dl className="mt-3 space-y-2.5 text-[14px] leading-relaxed">
            {script.map((l, i) => (
              <div key={i} className="grid grid-cols-[6rem_1fr] gap-3">
                <dt className="font-semibold text-[var(--mp-ink-2)]">
                  {l.speaker}
                </dt>
                <dd>{l.text}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}
