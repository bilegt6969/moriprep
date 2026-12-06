import type { IeltsTest } from "@/types/ielts";
import listeningV1T1 from "./listening/v1-t1";
import readingV1T1 from "./reading/v1-t1";
import writingV1T1 from "./writing/v1-t1";

/**
 * Every IELTS test the app serves. To add one, create a module next to the
 * others and list it here; lib/ielts/content.test.ts fails if a file in
 * data/ielts is missing from this list or does not validate.
 *
 * Only original content, or content we hold a written licence for, belongs
 * here (see `source` in types/ielts.ts).
 */
export const IELTS_TESTS: IeltsTest[] = [
  readingV1T1,
  listeningV1T1,
  writingV1T1,
];
