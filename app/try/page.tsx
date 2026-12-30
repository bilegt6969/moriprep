import { MockSession } from "@/components/mock/mock-session";
import { TRY_TEST, getMockTest, toPublicMock } from "@/lib/mock/tests";

export const metadata = {
  title: "Try 5 SAT questions free",
  description: "Five SAT-style questions, scored right away. No account needed.",
};

export default function TryPage() {
  return <MockSession test={toPublicMock(getMockTest(TRY_TEST)!)} homeHref="/question-rush" />;
}
