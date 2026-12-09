import type { IeltsVolume } from "@/types/ielts";

/**
 * Book covers for the IELTS shelf. Each volume gets a colour and a motif from
 * its number, so the shelf reads as a set without copying any publisher's
 * cover design.
 */

const THEMES = [
  { bg: "#174A78", ink: "#F4D36A", line: "#FFFFFF" },
  { bg: "#B64E3E", ink: "#F1DCA8", line: "#FFFFFF" },
  { bg: "#3F6B4F", ink: "#EBD27A", line: "#FFFFFF" },
  { bg: "#456A64", ink: "#F1CE65", line: "#FFFFFF" },
  { bg: "#594B72", ink: "#EAD9A1", line: "#FFFFFF" },
  { bg: "#A96A55", ink: "#F5E6C9", line: "#25384A" },
  { bg: "#31566F", ink: "#E4C56A", line: "#FFFFFF" },
  { bg: "#7C6A43", ink: "#F2DFA9", line: "#FFFFFF" },
  { bg: "#2E3A4E", ink: "#9FD3C7", line: "#FFFFFF" },
  { bg: "#7B3F47", ink: "#E6C98C", line: "#FFFFFF" },
] as const;

const ORIGINALS = { bg: "#1d1d1f", ink: "#5EE0E8", line: "#FFFFFF" } as const;

type Theme = { bg: string; ink: string; line: string };

export function coverTheme(volume: Pick<IeltsVolume, "number" | "series">): Theme {
  return volume.series === "original"
    ? ORIGINALS
    : THEMES[(volume.number - 1) % THEMES.length];
}

function Motif({ n, theme }: { n: number; theme: Theme }) {
  switch (n % 5) {
    case 0:
      return (
        <svg className="absolute bottom-[15%] left-[10%] h-[34%] w-[80%]" viewBox="0 0 240 120" fill="none">
          <path d="M8 94C42 94 42 28 76 28C110 28 110 94 144 94C178 94 178 28 232 28" stroke={theme.line} strokeOpacity=".9" strokeWidth="2" />
          <path d="M8 78C42 78 42 12 76 12C110 12 110 78 144 78C178 78 178 12 232 12" stroke={theme.ink} strokeWidth="2" />
          {[76, 144, 210].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 94 : 28} r="3.5" fill={theme.line} />
          ))}
        </svg>
      );
    case 1:
      return (
        <div className="absolute bottom-[12%] left-[10%] flex h-[38%] w-[80%] items-end gap-[6%]">
          {[68, 92, 54, 78, 44].map((h, i) => (
            <div
              key={i}
              className="w-[14%] rounded-t-full border"
              style={{
                height: `${h}%`,
                borderColor: i % 2 ? theme.ink : theme.line,
                backgroundColor: i % 2 ? `${theme.ink}22` : "transparent",
              }}
            />
          ))}
        </div>
      );
    case 2:
      return (
        <div className="absolute bottom-[13%] left-[10%] h-[36%] w-[80%]">
          <div className="absolute bottom-0 left-[12%] h-[72%] w-[76%] rounded-t-[50%] border-2" style={{ borderColor: theme.ink }} />
          <div className="absolute bottom-0 left-[30%] h-[96%] w-[40%] rounded-t-[50%] border" style={{ borderColor: theme.line }} />
          <div className="absolute bottom-[8%] right-[18%] h-3 w-3 rounded-full" style={{ backgroundColor: theme.ink }} />
        </div>
      );
    case 3:
      return (
        <svg className="absolute bottom-[13%] left-[10%] h-[36%] w-[80%]" viewBox="0 0 240 110" fill="none">
          <rect x="12" y="16" width="216" height="78" rx="39" stroke={theme.line} strokeOpacity=".75" />
          <rect x="42" y="32" width="156" height="46" rx="23" stroke={theme.ink} strokeWidth="2" />
          <circle cx="120" cy="55" r="15" fill={theme.ink} />
        </svg>
      );
    default:
      return (
        <div className="absolute bottom-[14%] left-[10%] h-[35%] w-[80%]">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="absolute rounded-full border"
              style={{
                width: `${36 + i * 8}%`,
                height: `${36 + i * 8}%`,
                left: `${50 - (36 + i * 8) / 2}%`,
                bottom: `${-8 + i * 2}%`,
                borderColor: i % 2 ? theme.line : theme.ink,
                opacity: 0.9 - i * 0.08,
              }}
            />
          ))}
        </div>
      );
  }
}

/** A 4:5 cover. `size` scales the type for the shelf or the volume header. */
export function VolumeCover({
  volume,
  size = "shelf",
}: {
  volume: Pick<IeltsVolume, "number" | "series">;
  size?: "shelf" | "hero";
}) {
  const theme = coverTheme(volume);
  const original = volume.series === "original";
  const hero = size === "hero";
  return (
    <div
      aria-hidden="true"
      className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px]"
      style={{ backgroundColor: theme.bg }}
    >
      {/* Spine highlight: light catching the edge of the board. */}
      <div className="absolute inset-y-0 left-0 w-[6%] bg-gradient-to-r from-black/20 via-white/10 to-transparent" />
      <div className="absolute inset-y-0 left-[7.5%] w-px bg-white/15" />
      <Motif n={original ? 3 : volume.number} theme={theme} />

      <p
        className={`absolute left-[12%] top-[8%] font-semibold uppercase tracking-[0.2em] text-white/70 ${hero ? "text-[11px]" : "text-[9px] sm:text-[10px]"}`}
      >
        {original ? "Mori Prep" : "Cambridge"}
      </p>
      <div className="absolute left-[12%] right-[8%] top-[20%]">
        <p
          className={`font-semibold uppercase tracking-[0.2em] ${hero ? "text-[11px]" : "text-[9px]"}`}
          style={{ color: theme.ink }}
        >
          IELTS Academic
        </p>
        <p
          className={`mt-2 font-medium leading-[0.95] tracking-[-0.045em] text-white ${hero ? "text-[36px]" : "text-[20px] sm:text-[24px] md:text-[26px]"}`}
        >
          {original ? (
            <>
              Original
              <br />
              tests
            </>
          ) : (
            <>
              Practice
              <br />
              tests
            </>
          )}
        </p>
      </div>
      <div className="absolute bottom-[7%] left-[12%] right-[8%] flex items-end justify-between">
        <p
          className={`font-medium uppercase leading-[1.35] tracking-[0.14em] text-white/65 ${hero ? "text-[10px]" : "text-[8px] sm:text-[9px]"}`}
        >
          {original ? (
            <>
              Written
              <br />
              in-house
            </>
          ) : (
            <>
              With
              <br />
              answers
            </>
          )}
        </p>
        <span
          className={`font-medium leading-none tracking-[-0.06em] text-white tabular-nums ${hero ? "text-[56px]" : "text-[34px] sm:text-[42px]"}`}
        >
          {original ? "M" : volume.number}
        </span>
      </div>
      <div className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-inset ring-white/10" />
    </div>
  );
}
