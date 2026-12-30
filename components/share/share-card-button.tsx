"use client";

import { Share2 } from "lucide-react";
import { useState } from "react";

export interface ShareCard {
  /** Small line on top, e.g. "CSCA Mathematics". */
  label: string;
  /** The number inside the ring, e.g. "41". */
  big: string;
  /** Under the number, e.g. "of 48 correct". */
  line: string;
  /** How much of the ring is filled, 0 to 1. */
  progress: number;
  color?: string;
  fileName: string;
}

const W = 1080;
const H = 1920;
const FONT = "-apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** Draws a 1080x1920 picture, the size of an Instagram story. */
async function draw(card: ShareCard): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const color = card.color ?? "#2997ff";
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  const write = (text: string, y: number, weight: number, max: number, width: number, fill: string) => {
    let size = max;
    do ctx.font = `${weight} ${size}px ${FONT}`;
    while (ctx.measureText(text).width > width && (size -= 4) > 28);
    ctx.fillStyle = fill;
    ctx.fillText(text, W / 2, y);
  };

  write(card.label, 400, 600, 68, W - 160, "#f5f5f7");

  const cy = 860;
  const radius = 330;
  ctx.lineWidth = 64;
  ctx.lineCap = "round";
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(W / 2, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (card.progress > 0) {
    ctx.beginPath();
    ctx.arc(W / 2, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, card.progress));
    ctx.stroke();
  }
  write(card.big, cy + 70, 700, 280, 460, "#ffffff");
  write(card.line, cy + 160, 500, 56, 460, "#a1a1a6");

  const horse = await loadImage("/character/yoga-horse.png");
  if (horse) {
    const h = 230;
    const w = (horse.naturalWidth / horse.naturalHeight) * h;
    ctx.drawImage(horse, (W - w) / 2, 1300, w, h);
  }
  // Instagram covers the bottom of a story, so nothing sits lower than this.
  write("www.moriprep.xyz", 1630, 500, 48, W - 160, "#a1a1a6");

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

/** Opens the phone's share sheet with the picture, or saves it on a computer. */
export function ShareCardButton({
  card,
  className = "mp-btn mp-btn--soft mp-press",
  children = "Share",
}: {
  card: ShareCard;
  className?: string;
  children?: React.ReactNode;
}) {
  const [state, setState] = useState<"idle" | "busy" | "saved" | "error">("idle");

  const share = async () => {
    setState("busy");
    try {
      const blob = await draw(card);
      if (!blob) throw new Error("no picture");
      const file = new File([blob], `${card.fileName}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          setState("idle");
          return;
        } catch (error) {
          // Closing the share sheet is a choice, not a failure.
          if ((error as Error)?.name === "AbortError") return setState("idle");
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setState("saved");
    } catch {
      setState("error");
    }
  };

  return (
    <button type="button" onClick={share} disabled={state === "busy"} className={className}>
      <Share2 aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span aria-live="polite">
        {state === "saved" ? "Picture saved" : state === "error" ? "Couldn't make the picture" : children}
      </span>
    </button>
  );
}
