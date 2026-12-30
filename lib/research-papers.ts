/**
 * Papers shown on /research. Add a paper here and it appears in the list, on
 * its own page and in the sitemap. Only list papers that are already public,
 * and copy the numbers from the published version.
 */

export type ResearchPaper = {
  slug: string;
  title: string;
  /** One or two plain sentences for the list. */
  excerpt: string;
  /** Shown to readers, same format as the blog. */
  date: string;
  isoDate: string;
  /** Say plainly what this is: "Preprint, not peer reviewed". */
  status: string;
  topics: string[];
  author: { name: string; affiliation: string; orcid: string };
  supervisor: string;
  doi: string;
  publisher: string;
  /** The same file as the published record, in public/papers. */
  pdf: { href: string; pages: number; size: string };
  /** "Plain words" sections written for people outside the field. */
  summary: { heading: string; body: string[]; points?: string[] }[];
  /** Word for word from the published version. */
  abstract: { label: string; text: string }[];
  disclosures: { label: string; text: string }[];
  citation: string;
};

export const RESEARCH_PAPERS: ResearchPaper[] = [
  {
    slug: "when-the-clock-is-wrong",
    title:
      "When the Clock Is Wrong: Recording Errors, Data Cleaning and the Relation Between Response Time and Correctness in Two Public Practice Datasets",
    excerpt:
      "Practice platforms record how long you take on a question. But what if the clock keeps running after you answer? This study measures how far that can change what the data seems to say.",
    date: "23 December, 2026",
    isoDate: "2026-12-23",
    status: "Preprint, not peer reviewed",
    topics: ["Preprint", "Learning analytics", "Data cleaning"],
    author: {
      name: "Bilegt Amartuvshin",
      affiliation: "Mongolian University of Science and Technology",
      orcid: "0009-0001-2117-3256",
    },
    supervisor: "Ulziibayar Sonom-Ochir, Ph.D.",
    doi: "10.5281/zenodo.25562774",
    publisher: "Zenodo",
    pdf: { href: "/papers/when-the-clock-is-wrong.pdf", pages: 18, size: "726 KB" },
    summary: [
      {
        heading: "The question",
        body: [
          "Online practice platforms save how long a learner spends on each question. Researchers use those times to ask whether slower answers are more often right.",
          "That only works if the saved number is the time before the answer. If the clock keeps running while a learner reads a hint or tries again, wrong answers get extra time. Slow then seems to mean wrong, even when the learner did nothing differently.",
        ],
      },
      {
        heading: "What the study did",
        body: [
          "It used two public datasets: ASSISTments 2009–10 (81,543 responses from 1,568 learners) and a sample of EdNet-KT1 (110,467 responses from 1,817 learners).",
          "ASSISTments saved two times for the same answers, so the two clocks could be compared directly. The study also added timing errors on purpose, and compared their effect with 27 ways of cleaning the data and 11 ways of repairing it.",
        ],
      },
      {
        heading: "What it found",
        body: [],
        points: [
          "With time to the first response, each doubling of time went with a 0.69 point higher chance of a right answer. With the full completion time, it went with a 9.42 point lower chance.",
          "That is a shift of 10.11 points. The largest shift from any cleaning choice was 1.82.",
          "None of the cleaning or repair rules tested removed the shift.",
        ],
      },
      {
        heading: "What it does not show",
        body: [
          "The study covers two datasets, and most of the errors in it were added by the author. It does not show how common such errors are. The results are associations: they do not mean that working slower or faster makes an answer right or wrong.",
        ],
      },
    ],
    abstract: [
      {
        label: "Background",
        text: "Practice platforms store how long learners take, and researchers relate these times to correctness. A stored time can include events that happen after the answer.",
      },
      {
        label: "Aims",
        text: "We asked how far recording errors move the within-learner relation between time and correctness, compared with ordinary data cleaning.",
      },
      {
        label: "Methods",
        text: "We used ASSISTments 2009–10 (81,543 responses, 1,568 learners) and a sample of EdNet-KT1 (110,467 responses, 1,817 learners), with learner and problem fixed effects. We compared two recorded clocks in ASSISTments, added errors at chosen sizes, tried 27 cleaning versions and 11 repair methods, and ran a simulation.",
      },
      {
        label: "Results",
        text: "With time to the first response, the ASSISTments slope was +0.69 percentage points per doubling of time (95% CI +0.34 to +1.05). With recorded completion time, which is longer for 91.5% of wrong first answers and almost no right ones, it was −9.42: a paired shift of −10.11 (−10.47 to −9.74). The largest cleaning shift was 1.82. Without records where help came first, the sign reversal disappeared, because the first slope was already negative (−2.44), but the shift remained (−9.70). No tested cleaning or repair rule removed the shift. Transplanting the extra time into EdNet gave a similar shift (−8.47). Errors that ignored correctness mostly weakened the relation.",
      },
      {
        label: "Conclusions",
        text: "A correctly stored time can be the wrong predictor when it includes what followed the answer. Researchers should check what a clock covers before cleaning it. The evidence, two datasets and mostly invented errors, does not show how common such errors are.",
      },
    ],
    disclosures: [
      {
        label: "Mori Prep",
        text: "The author co-founded and develops Mori Prep. The study makes no claim about how well Mori Prep works, and it uses no records from Mori Prep learners.",
      },
      {
        label: "Use of AI",
        text: "The analysis code, tests, figures and text were written and revised with AI tools. The paper describes how they were used and what the author reviewed.",
      },
      { label: "Funding", text: "This study received no funding." },
    ],
    citation:
      "Amartuvshin, B. (2026). When the Clock Is Wrong: Recording Errors, Data Cleaning and the Relation Between Response Time and Correctness in Two Public Practice Datasets. Zenodo. https://doi.org/10.5281/zenodo.25562774",
  },
];

export const doiUrl = (doi: string) => `https://doi.org/${doi}`;

export const getPaper = (slug: string) =>
  RESEARCH_PAPERS.find((paper) => paper.slug === slug);
