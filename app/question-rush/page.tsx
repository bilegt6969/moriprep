import { sampleQuestions } from "@/lib/mock/samples";
import { DSATPracticeCards } from "components/dsat/dsat-practice-cards";
import { PublicIntroGate } from "components/intro/public-intro-gate";
import { QuestionRushIntro } from "components/intro/question-rush-intro";

export default function DSATPage() {
  return (
    <PublicIntroGate
      intro={<QuestionRushIntro samples={sampleQuestions(1, 4)} />}
      appParams={["configure"]}
    >
      <DSATPracticeCards />
    </PublicIntroGate>
  );
}
