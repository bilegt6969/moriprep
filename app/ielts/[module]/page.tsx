import { redirect } from "next/navigation";

/** /ielts/reading, /ielts/listening and /ielts/writing open the shared library. */
export default function IeltsModuleIndex() {
  redirect("/ielts");
}
