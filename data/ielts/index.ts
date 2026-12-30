import type { IeltsTest } from "@/types/ielts";
import { CAMBRIDGE_TESTS } from "./cambridge";
import listeningV100T1 from "./listening/v100-t1";
import readingV100T1 from "./reading/v100-t1";
import readingV100T2 from "./reading/v100-t2";
import writingV100T1 from "./writing/v100-t1";

/**
 * Every IELTS test the app serves. To add one, create a module next to the
 * others and list it here; lib/ielts/content.test.ts fails if a file in
 * data/ielts is missing from this list or does not validate.
 *
 * Only original content, or content we hold a written licence for, belongs
 * here (see `source` in types/ielts.ts).
 *
 * Volumes 1-20 are the Cambridge IELTS books (data/ielts/cambridge, generated
 * by scripts/convert-cambridge-ielts.py). Our own tests live in volume 100.
 */
export const IELTS_TESTS: IeltsTest[] = [
  ...CAMBRIDGE_TESTS,
  readingV100T1,
  readingV100T2,
  listeningV100T1,
  writingV100T1,
];
