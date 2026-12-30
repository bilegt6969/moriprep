import { CscaHome } from "@/components/mock/csca-home";
import { CSCA_MATH_1, getMockTest, gradeMock } from "@/lib/mock/tests";

export const metadata = {
  title: "CSCA Mathematics mock test",
  description:
    "A free 60-minute CSCA Mathematics mock test with 48 original questions.",
};

export default function CscaPage() {
  const test = getMockTest(CSCA_MATH_1)!;
  const topics = gradeMock(test, {}).groups.map(({ name, total }) => ({ name, total }));
  return (
    <CscaHome
      testId={test.id}
      count={test.questions.length}
      minutes={test.durationMin!}
      topics={topics}
    />
  );
}
