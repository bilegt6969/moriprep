import { IeltsLibrary } from "@/components/ielts/ielts-library";
import { listVolumes } from "@/lib/ielts/content";

export const metadata = { title: "IELTS Academic practice" };

/** The IELTS library: every volume, each opening to its skills. */
export default function IeltsLibraryPage() {
  return <IeltsLibrary volumes={listVolumes()} />;
}
