/**
 * Every post in app/blog/[id]/page.tsx: the blog index, page titles and the
 * sitemap read this list. app/sitemap.test.ts fails if a post is added there
 * and not here.
 */
export const BLOG_POST_LIST = [
  {
    id: "beyond-the-sat-accessible-university-preparation",
    title:
      "Beyond the SAT: Making IELTS and Mongolia's Entrance Exam Preparation Accessible to Everyone",
    excerpt:
      "Mori Prep is expanding beyond the Digital SAT to bring IELTS and Mongolia's national university entrance exam preparation into one accessible platform.",
    date: "27 November, 2026",
    categories: ["News", "Education"],
  },
  {
    id: "building-an-ai-tutor-for-digital-sat",
    title:
      "Building an AI Tutor for the Digital SAT: What We’re Learning at Mori Prep",
    excerpt:
      "Mori Prep is building an AI tutor for Digital SAT preparation. We explain how it works, why it checks its own answers, and what still isn’t ready.",
    date: "21 November, 2026",
    categories: ["News", "Education", "AI"],
  },
  {
    id: "rethinking-educational-technology-mongolia",
    title:
      "From Digital Classrooms to Better Learning: Rethinking Educational Technology in Mongolia",
    excerpt:
      "Are digital learning tools actually helping Mongolian students learn better, and how can we measure that? We explore how educational technology, data science, and research can make digital education more effective and equitable.",
    date: "7 November, 2026",
    categories: ["News", "Education", "EdTech", "Data Science"],
  },
  {
    id: "data-science-equitable-learning",
    title:
      "Beyond Free SAT Prep: Can Data Science Make Learning More Equitable?",
    excerpt:
      "Making education free is a good place to start. But what happens after a student gains access to it? We explore how learning analytics and data science can help make free educational resources more effective for the students who need them most.",
    date: "12 October, 2026",
    categories: ["News", "Education", "Data Science"],
  },
  {
    id: "closing-dsat-information-gap",
    title: "Closing the DSAT Information Gap in Mongolia",
    excerpt:
      "Mongolian students are not lacking ability. They are lacking equal access to information. And Mori Prep is Bytecode's attempt to remove money as the bridge across that gap. Learn how we're building a non-profit SAT preparation infrastructure to ensure financial status never stands between a Mongolian student and world-class higher education.",
    date: "13 May, 2026",
    categories: ["News", "Education"],
  },
  {
    id: "integrating-college-board-question-bank",
    title: "Integrating the Official College Board Question Bank",
    excerpt:
      "How we brought thousands of official Digital SAT practice questions, multi-stage adaptive testing logic, and curated prep resources under one seamless, 100% free dashboard built for student success.",
    date: "2 April, 2026",
    categories: ["News", "Education"],
  },
];

export const BLOG_POSTS = BLOG_POST_LIST.map((post) => post.id);

export const getBlogPost = (id: string) =>
  BLOG_POST_LIST.find((post) => post.id === id);

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// "27 November, 2026" -> "2026-11-27" (schema.org wants ISO 8601 dates).
export function toIsoDate(date: string) {
  const m = /^(\d{1,2}) (\w+), (\d{4})$/.exec(date.trim());
  const month = m ? MONTHS.indexOf(m[2]) : -1;
  if (!m || month < 0) return undefined;
  return `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}
