import { TestSession } from "@/components/ielts/test-session";
import { WritingSession } from "@/components/ielts/writing-session";
import { getPublicTestAt } from "@/lib/ielts/content";
import { isIeltsModule, parsePositiveInt } from "@/lib/ielts/routes";
import { notFound } from "next/navigation";

type Params = Promise<{ module: string; volume: string; test: string }>;

async function load(params: Params) {
  const { module, volume, test } = await params;
  const v = parsePositiveInt(volume);
  const n = parsePositiveInt(test);
  if (!isIeltsModule(module) || v === null || n === null) return null;
  // Answer keys are stripped here; the browser marks through the API.
  return getPublicTestAt(module, v, n);
}

export async function generateMetadata({ params }: { params: Params }) {
  const test = await load(params);
  return test ? { title: `${test.title} · IELTS practice` } : {};
}

export default async function IeltsTestPage({ params }: { params: Params }) {
  const test = await load(params);
  if (!test) notFound();

  const backHref = `/ielts/${test.module}/${test.volume}`;
  return test.module === "writing" ? (
    <WritingSession key={test.id} test={test} backHref={backHref} />
  ) : (
    <TestSession key={test.id} test={test} backHref={backHref} />
  );
}
