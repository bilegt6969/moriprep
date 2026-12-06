/**
 * Tiny synthesized sound effects for lessons (no audio files to load).
 * Every sound is short and quiet, and only plays after a user gesture.
 */

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, at: number, dur: number, type: OscillatorType = "sine", vol = 0.07) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const SOUND_KEY = "mori.lessonSound";

export const sfx = {
  tap: () => tone(520, 0, 0.06, "sine", 0.035),
  correct: () => {
    tone(784, 0, 0.12, "triangle");
    tone(1175, 0.08, 0.2, "triangle");
  },
  wrong: () => {
    tone(196, 0, 0.16, "square", 0.025);
    tone(165, 0.1, 0.22, "square", 0.025);
  },
  part: () => {
    tone(659, 0, 0.1, "triangle");
    tone(880, 0.08, 0.1, "triangle");
    tone(1319, 0.16, 0.24, "triangle");
  },
  fanfare: () => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.28, "triangle", 0.06));
  },
};
