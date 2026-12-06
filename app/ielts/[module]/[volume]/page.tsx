import { VolumeView } from "@/components/ielts/volume-view";
import { MODULE_META } from "@/components/ielts/module-meta";
import { listTests } from "@/lib/ielts/content";
import { isIeltsModule, parsePositiveInt } from "@/lib/ielts/routes";
import { notFound } from "next/navigation";

type Params = Promise<{ module: string; volume: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { module, volume } = await params;
  if (!isIeltsModule(module)) return {};
  return { title: `IELTS ${MODULE_META[module].label} · Volume ${volume}` };
}

export default async function IeltsVolumePage({ params }: { params: Params }) {
  const { module, volume } = await params;
  const v = parsePositiveInt(volume);
  if (!isIeltsModule(module) || v === null) notFound();

  const tests = listTests({ module, volume: v });
  if (!tests.length) notFound();

  return <VolumeView module={module} volume={v} tests={tests} />;
}
