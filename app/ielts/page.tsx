import { IeltsLibrary } from "@/components/ielts/ielts-library";
import { listTests, listVolumes } from "@/lib/ielts/content";

export const metadata = {
  title: "IELTS Academic practice tests",
  description:
    "Timed IELTS Academic Reading tests with band scores, plus Listening and Writing practice sets. Free.",
};

/** The IELTS library: every book, each opening to its tests. */
export default function IeltsLibraryPage() {
  return <IeltsLibrary volumes={listVolumes()} tests={listTests()} />;
}
