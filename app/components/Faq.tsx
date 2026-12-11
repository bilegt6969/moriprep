"use client";

import { useState } from "react";

export function Faq() {
  const faqs = [
    {
      question: "Is Mori Prep really 100% free?",
      answer:
        "Yes, absolutely. Mori Prep is a non-profit open education initiative under Bytecode. There are zero subscriptions, paywalls, or hidden fees. We believe quality Digital SAT prep should be accessible to every student in Mongolia regardless of financial background.",
    },
    {
      question: "Are practice questions aligned with the official Digital SAT?",
      answer:
        "Yes. Mori Prep is the pioneer platform in Mongolia to integrate the complete College Board DSAT Question Bank. All questions mirror official exam timing, domain classifications, and multi-stage adaptive module structures.",
    },
    {
      question: "What study materials are included on the platform?",
      answer:
        "You get complete access to thousands of official College Board questions, step-by-step Reading, Writing, and Math strategy lessons, downloadable formula cheat sheets, and curated prep books directly from your dashboard.",
    },
    {
      question: "Do I need to pay anything, ever?",
      answer:
        "No. Mori Prep is 100% free, permanently — no subscriptions, no paywalls, no hidden fees.",
    },
  ];

  return (
    <section id="faq" className="lp-container" aria-labelledby="faq-heading">
      <div className="lp-section lp-hairline grid grid-cols-1 items-start gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <div className="md:sticky md:top-28">
          <h2 id="faq-heading" className="lp-title">
            Frequently asked questions
          </h2>
          <p className="lp-lede mt-4">
            Still curious?{" "}
            <a
              href="/contact"
              className="text-[#121212] underline decoration-[#d6d2cc] underline-offset-4 transition-colors hover:decoration-[#121212]"
            >
              Write to us
            </a>
            .
          </p>
        </div>

        <div className="border-t border-[#efece8]">
          {faqs.map((faq, index) => (
            <FaqItem
              key={faq.question}
              id={`faq-${index}`}
              question={faq.question}
              answer={faq.answer}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function FaqItem({
  id,
  question,
  answer,
}: {
  id: string;
  question: string;
  answer: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-[#efece8]">
      <h3>
        <button
          type="button"
          id={`${id}-trigger`}
          aria-expanded={isOpen}
          aria-controls={`${id}-panel`}
          onClick={() => setIsOpen((open) => !open)}
          className="group flex min-h-[3.75rem] w-full items-center justify-between gap-6 py-5 text-left"
        >
          <span className="text-[1.0625rem] font-medium leading-snug tracking-[-0.01em] text-[#121212] transition-colors group-hover:text-[#57534e]">
            {question}
          </span>
          <span
            className="relative h-3.5 w-3.5 shrink-0 text-[#121212]"
            aria-hidden="true"
          >
            <span className="absolute left-0 top-1/2 h-[1.5px] w-3.5 -translate-y-1/2 rounded-full bg-current" />
            <span
              className={`absolute left-1/2 top-0 h-3.5 w-[1.5px] -translate-x-1/2 rounded-full bg-current transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
                isOpen ? "scale-y-0" : "scale-y-100"
              }`}
            />
          </span>
        </button>
      </h3>
      <div
        id={`${id}-panel`}
        role="region"
        aria-labelledby={`${id}-trigger`}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden" inert={!isOpen}>
          <p className="lp-body max-w-[60ch] pb-6 pr-8 text-[1rem]">{answer}</p>
        </div>
      </div>
    </div>
  );
}
