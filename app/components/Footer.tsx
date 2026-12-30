"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

// NOTE: this component previously existed as three byte-for-byte identical
// files in the project. This is the single canonical version — delete the
// other two copies and import this one everywhere instead, so a future fix
// only has to happen once.

function FooterLogo() {
  const [isError, setIsError] = useState(false);

  if (isError) {
    // Decorative logo failing to load shouldn't break the footer layout —
    // reserve the same box and fail silently rather than showing a
    // broken-image icon in the header row of the footer.
    return <div className="h-[30px] w-[32px]" aria-hidden="true" />;
  }

  return (
    <Image
      src="/logo/logo-96.png"
      alt="Mori Prep"
      width={32}
      height={30}
      className="grayscale hover:grayscale-30 hover:opacity-80 transition-all"
      onError={() => setIsError(true)}
    />
  );
}

export function Footer() {
  return (
    <footer className="bg-white w-full py-12 lg:py-16 px-[clamp(1.25rem,4vw,2.5rem)] flex justify-center font-sans border-t border-[#ececef]">
      <div className="max-w-6xl w-full flex flex-col gap-10 lg:gap-12 lg:flex-row lg:justify-between lg:items-start">
        {/* Top row on mobile: Logo + Socials side by side */}
        <div className="flex items-center justify-between lg:block lg:flex-shrink-0 lg:pt-[2px]">
          <Link href="/">
            <FooterLogo />
          </Link>

          {/* Socials shown here only on mobile, next to logo */}
          <ul className="flex items-center gap-5 text-[#a3a3a3] lg:hidden">
            <li>
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://instagram.com/moriprep.xyz"
                className="-m-2 inline-flex p-2 hover:text-[#111] transition-colors"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
                    fill="currentColor"
                  ></path>
                </svg>
              </a>
            </li>
            <li>
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://www.linkedin.com/company/bytecodemn"
                className="-m-2 inline-flex p-2 hover:text-[#111] transition-colors"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
                    fill="currentColor"
                  ></path>
                </svg>
              </a>
            </li>
            <li>
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://www.tiktok.com/@moriprep.xyz"
                className="-m-2 inline-flex p-2 hover:text-[#111] transition-colors"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.33 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"
                    fill="currentColor"
                  ></path>
                </svg>
              </a>
            </li>
          </ul>
        </div>

        {/* Nav columns: 2-col grid on mobile, flex row on desktop */}
        <nav className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-10 lg:flex lg:flex-1 lg:flex-nowrap lg:ml-[10%] lg:gap-20 lg:gap-24">
          <div className="flex flex-col gap-4 lg:gap-5 min-w-[120px]">
            <h3 className="text-[#111] font-medium text-[15px]">Product</h3>
            <ul className="flex flex-col gap-3 lg:gap-3.5 text-[#a3a3a3] text-[15px]">
              <li>
                <Link
                  href="/question-rush"
                  className="-my-1 inline-block py-1 hover:text-[#111] transition-colors"
                >
                  Practice
                </Link>
              </li>
              <li>
                <Link
                  href="/lessons"
                  className="-my-1 inline-block py-1 hover:text-[#111] transition-colors"
                >
                  Lessons
                </Link>
              </li>
              <li>
                <Link
                  href="/blog"
                  className="-my-1 inline-block py-1 hover:text-[#111] transition-colors"
                >
                  Blog
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-4 lg:gap-5 min-w-[120px]">
            <h3 className="text-[#111] font-medium text-[15px]">
              Organization
            </h3>
            <ul className="flex flex-col gap-3 lg:gap-3.5 text-[#a3a3a3] text-[15px]">
              <li>
                <Link
                  href="/info/story"
                  className="-my-1 inline-block py-1 hover:text-[#111] transition-colors"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  href="/blog"
                  className="-my-1 inline-block py-1 hover:text-[#111] transition-colors"
                >
                  Blog
                </Link>
              </li>
              <li>
                <Link
                  href="/research"
                  className="-my-1 inline-block py-1 hover:text-[#111] transition-colors"
                >
                  Research
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="-my-1 inline-block py-1 hover:text-[#111] transition-colors"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-4 lg:gap-5 min-w-[120px]">
            <h3 className="text-[#111] font-medium text-[15px]">Legal</h3>
            <ul className="flex flex-col gap-3 lg:gap-3.5 text-[#a3a3a3] text-[15px]">
              <li>
                <Link
                  href="/info/privacy-policy"
                  className="-my-1 inline-block py-1 hover:text-[#111] transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/info/terms"
                  className="-my-1 inline-block py-1 hover:text-[#111] transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/info/cookie-policy"
                  className="-my-1 inline-block py-1 hover:text-[#111] transition-colors"
                >
                  Cookie Policy
                </Link>
              </li>
            </ul>
          </div>
        </nav>

        {/* Bottom row on mobile: just copyright (socials moved up top). Desktop: original right column */}
        <div className="flex items-center justify-between pt-8 border-t border-[#f0f0f0] lg:pt-0 lg:border-0 lg:flex-col lg:items-end lg:gap-5 lg:justify-start">
          <p className="flex flex-col items-end text-right text-[15px] font-medium text-[#a3a3a3]">
            <span>© 2026 Mori Prep</span>
            <span>Powered by Bytecode</span>
          </p>

          {/* Socials shown here only on desktop */}
          <ul className="hidden lg:flex items-center gap-5 text-[#a3a3a3]">
            <li>
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://instagram.com/moriprep.xyz"
                className="-m-2 inline-flex p-2 hover:text-[#111] transition-colors"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
                    fill="currentColor"
                  ></path>
                </svg>
              </a>
            </li>
            <li>
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://www.linkedin.com/company/bytecodemn"
                className="-m-2 inline-flex p-2 hover:text-[#111] transition-colors"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
                    fill="currentColor"
                  ></path>
                </svg>
              </a>
            </li>
            <li>
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://www.tiktok.com/@moriprep.xyz"
                className="-m-2 inline-flex p-2 hover:text-[#111] transition-colors"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"
                    fill="currentColor"
                  ></path>
                </svg>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
