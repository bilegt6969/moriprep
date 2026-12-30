import { MockSession } from "@/components/mock/mock-session";
import { CSCA_MATH_1, getMockTest, toPublicMock } from "@/lib/mock/tests";

export const metadata = { title: "CSCA Mathematics, Mock 1" };

export default function CscaMathMock1Page() {
  const test = toPublicMock(getMockTest(CSCA_MATH_1)!);
  return (
    <MockSession
      test={test}
      homeHref="/csca"
      intro="The clock starts when you do, and keeps running if you leave. Your answers stay on this device."
    />
  );
}
