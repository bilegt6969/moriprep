/**
 * The public intros at /question-rush and /practice-test: signed-out visitors
 * (and search engines) see what is inside; signed-in students see the app.
 */

/** Set while someone is signed in on this browser. A display hint, not auth. */
export const SIGNED_IN_HINT_KEY = "mori.signedIn";

/**
 * Runs before the page paints. The served HTML is always the intro, so this
 * keeps it hidden from people about to see the app instead: students who are
 * signed in, and links into a test or a setup dialog.
 */
export const SKIP_INTRO_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(
  SIGNED_IN_HINT_KEY,
)})||/[?&](test|attempt|configure)=/.test(location.search))document.documentElement.dataset.skipIntro=""}catch(e){}`;

export function rememberSignedIn(signedIn: boolean) {
  if (signedIn) document.documentElement.dataset.skipIntro = "";
  else delete document.documentElement.dataset.skipIntro;
  try {
    if (signedIn) localStorage.setItem(SIGNED_IN_HINT_KEY, "1");
    else localStorage.removeItem(SIGNED_IN_HINT_KEY);
  } catch {
    // Storage blocked: the intro shows for a moment before the app.
  }
}

/**
 * Question counts by domain, written into the page so it needs no request.
 * lib/public-intro.test.ts fails if the question files change.
 */
export const BANK_COUNTS = {
  rw: {
    "Information and Ideas": 609,
    "Craft and Structure": 521,
    "Expression of Ideas": 438,
    "Standard English Convention": 462,
  },
  math: {
    Algebra: 568,
    "Advanced Math": 477,
    "Problem-Solving and Data Analysis": 383,
    "Geometry and Trigonometry": 269,
  },
} as const;

const sum = (counts: Record<string, number>) =>
  Object.values(counts).reduce((total, n) => total + n, 0);

export const RW_TOTAL = sum(BANK_COUNTS.rw);
export const MATH_TOTAL = sum(BANK_COUNTS.math);
export const BANK_TOTAL = RW_TOTAL + MATH_TOTAL;
