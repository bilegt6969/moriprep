import { readFile } from "fs/promises";
import { ImageResponse } from "next/og";
import { join } from "path";

/** The card shown when a Mori Prep link is shared. */
export default async function OpengraphImage(): Promise<ImageResponse> {
  const [font, logo] = await Promise.all([
    readFile(join(process.cwd(), "./fonts/Inter-Bold.ttf")),
    readFile(
      join(process.cwd(), "./public/favicon/android-chrome-512x512.png"),
    ),
  ]);

  return new ImageResponse(
    (
      <div tw="flex h-full w-full flex-col items-center justify-center bg-white">
        <img
          src={`data:image/png;base64,${logo.toString("base64")}`}
          width={240}
          height={240}
          alt=""
        />
        <p tw="mt-6 mb-0 text-8xl font-bold text-[#121212]">Mori Prep</p>
        <p tw="mt-6 mb-0 text-4xl font-bold text-[#6e6e76]">
          Free Digital SAT practice and lessons
        </p>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        {
          name: "Inter",
          data: Uint8Array.from(font).buffer,
          style: "normal",
          weight: 700,
        },
      ],
    },
  );
}
