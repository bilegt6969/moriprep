import { CopyButton } from "@/components/research/copy-button";
import { doiUrl, getPaper, RESEARCH_PAPERS } from "@/lib/research-papers";
import { ArrowLeft, ArrowUpRight, Download, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return RESEARCH_PAPERS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const paper = getPaper((await params).slug);
  if (!paper) return {};
  const url = `https://www.moriprep.xyz/research/${paper.slug}`;
  return {
    title: paper.title,
    description: paper.excerpt,
    authors: [{ name: paper.author.name }],
    alternates: { canonical: url },
    openGraph: { title: paper.title, description: paper.excerpt, url, type: "article", images: "/opengraph-image" },
  };
}

const H2 = "mb-4 text-[23px] font-medium leading-7 tracking-[-0.44px] text-[#343433]";
const PILL =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold outline-none transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-[#3784f4] focus-visible:ring-offset-2 active:scale-[0.97]";
const LINK = "text-[#1a6fd6] underline-offset-2 hover:underline";

export default async function PaperPage({ params }: Props) {
  const paper = getPaper((await params).slug);
  if (!paper) notFound();
  const url = doiUrl(paper.doi);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    headline: paper.title,
    description: paper.excerpt,
    datePublished: paper.isoDate,
    creativeWorkStatus: paper.status,
    sameAs: url,
    identifier: `doi:${paper.doi}`,
    author: {
      "@type": "Person",
      name: paper.author.name,
      affiliation: paper.author.affiliation,
      sameAs: `https://orcid.org/${paper.author.orcid}`,
    },
    publisher: { "@type": "Organization", name: paper.publisher },
  };

  return (
    <main className="min-h-screen bg-white font-sans selection:bg-[#D8ECFC] selection:text-[#008cff]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <div className="mx-auto max-w-[48rem] px-4 pb-12 pt-24 sm:px-6 sm:pb-16 md:pb-24 md:pt-32">
        <Link
          href="/research"
          className="group mb-6 inline-flex items-center gap-2 text-[14px] font-medium text-[#6e6e76] transition-colors hover:text-[#343433] sm:mb-8 sm:text-[15px]"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
          Back to Research
        </Link>

        <header className="mb-8 sm:mb-12">
          <p className="mb-4 text-[13px] text-[#6e6e76] sm:mb-6 sm:text-[15px]">
            {paper.date} by <strong className="font-medium text-[#343433]">{paper.author.name}</strong>
            <span className="mx-2">/</span>
            {paper.status}
          </p>
          <h1 className="text-[28px] font-medium leading-[34px] tracking-[-1px] text-[#343433] sm:text-[32px] sm:leading-[38px] md:text-[44px] md:leading-[48px] md:tracking-[-1.35px]">
            {paper.title}
          </h1>
          <div className="mt-7 flex flex-wrap gap-2">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#121212] px-5 text-[15px] font-semibold text-white outline-none transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-[#3784f4] focus-visible:ring-offset-2 active:scale-[0.97]"
            >
              Read the paper
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              <span className="sr-only">on {paper.publisher}, opens in a new tab</span>
            </a>
            <CopyButton text={paper.citation}>Copy citation</CopyButton>
          </div>
        </header>

        <article className="text-[15px] leading-[24px] tracking-[-0.22px] text-[#494440] sm:text-[16px] sm:leading-[25px] md:text-[17px] md:leading-[26px]">
          {paper.summary.map((section) => (
            <section key={section.heading} className="pb-10">
              <h2 className={H2}>{section.heading}</h2>
              {section.body.map((text) => (
                <p key={text} className="pb-4 last:pb-0">
                  {text}
                </p>
              ))}
              {section.points && (
                <ul className="list-disc space-y-3 pl-5 marker:text-[#a1a1a8]">
                  {section.points.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <section className="border-t border-[#ececef] pb-10 pt-10">
            <h2 className={H2}>Abstract</h2>
            <dl className="space-y-4">
              {paper.abstract.map(({ label, text }) => (
                <div key={label}>
                  <dt className="font-semibold text-[#343433]">{label}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </section>
        </article>

        <footer className="border-t border-[#ececef] pt-10 text-[14px] leading-[22px] text-[#6e6e76] sm:text-[15px]">
          <dl className="space-y-6">
            <div>
              <dt className="mb-1 font-medium text-[#343433]">Author</dt>
              <dd>
                {paper.author.name}, {paper.author.affiliation}. Supervisor: {paper.supervisor}{" "}
                <a href={`https://orcid.org/${paper.author.orcid}`} target="_blank" rel="noopener noreferrer" className={LINK}>
                  ORCID profile
                </a>
              </dd>
            </div>
            {paper.disclosures.map(({ label, text }) => (
              <div key={label}>
                <dt className="mb-1 font-medium text-[#343433]">{label}</dt>
                <dd>{text}</dd>
              </div>
            ))}
            <div>
              <dt className="mb-1 font-medium text-[#343433]">How to cite</dt>
              <dd className="break-words">{paper.citation}</dd>
            </div>
          </dl>
        </footer>

        <section aria-labelledby="paper-pdf" className="mt-12 border-t border-[#ececef] pt-10">
          <h2 id="paper-pdf" className={H2}>
            Full paper
          </h2>
          <div className="overflow-hidden rounded-[28px] bg-[#f5f5f7]">
            <div className="flex flex-wrap items-center gap-4 p-5">
              <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#fff0e6] text-[#c2410c]">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#121212]">PDF</p>
                <p className="text-[14px] text-[#6e6e76]">
                  {paper.pdf.pages} pages, {paper.pdf.size}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 max-sm:w-full">
                <a href={paper.pdf.href} target="_blank" rel="noopener" className={`${PILL} bg-[#121212] text-white`}>
                  Open
                  <span className="sr-only">the PDF in a new tab</span>
                </a>
                <a href={paper.pdf.href} download className={`${PILL} bg-white text-[#121212]`}>
                  <Download aria-hidden="true" className="h-4 w-4" />
                  Download
                </a>
              </div>
            </div>
            {/* Phone browsers show only the first page of an embedded PDF, so they get the buttons alone. */}
            <iframe
              src={`${paper.pdf.href}#navpanes=0&view=FitH`}
              title={`${paper.title} (PDF)`}
              loading="lazy"
              className="hidden h-[80vh] w-full border-0 bg-white md:block"
            />
          </div>
        </section>
      </div>
    </main>
  );
}
