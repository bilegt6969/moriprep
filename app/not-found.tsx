import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="min-h-screen bg-white flex flex-col items-center justify-center px-6 py-24 font-sans">
      <div className="max-w-md w-full text-center flex flex-col items-center">
        <p className="mb-4 text-[15px] font-medium text-gray-500">404</p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-gray-900 mb-4 text-balance">
          We can&apos;t find that page.
        </h1>
        <p className="text-[17px] text-gray-500 mb-10 leading-relaxed text-pretty">
          The link may be old or mistyped.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
          <Link
            href="/overview"
            className="w-full sm:w-auto px-6 py-3 text-sm font-medium text-white bg-black rounded-full hover:bg-gray-800 active:scale-[0.96] transition-[background-color,transform] duration-150"
          >
            Go to Overview
          </Link>
          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-3 text-sm font-medium text-gray-900 bg-gray-50 hover:bg-gray-100 rounded-full active:scale-[0.96] transition-[background-color,transform] duration-150"
          >
            Return Home
          </Link>
        </div>
      </div>
    </main>
  );
}
