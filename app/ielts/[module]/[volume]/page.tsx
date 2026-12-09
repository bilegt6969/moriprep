import { VolumeView } from "@/components/ielts/volume-view";
import { MODULE_META } from "@/components/ielts/module-meta";
import { getVolume, listTests } from "@/lib/ielts/content";
import { isIeltsModule, parsePositiveInt } from "@/lib/ielts/routes";
import { notFound } from "next/navigation";

type Params = Promise<{ module: string; volume: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { module, volume } = await params;
  const v = parsePositiveInt(volume);
  const info = v === null ? null : getVolume(v);
  if (!isIeltsModule(module) || !info) return {};
  return { title: `${info.title} · IELTS ${MODULE_META[module].label}` };
}

export default async function IeltsVolumePage({ params }: { params: Params }) {
  const { module, volume } = await params;
  const v = parsePositiveInt(volume);
  if (!isIeltsModule(module) || v === null) notFound();

  const tests = listTests({ module, volume: v });
  const info = getVolume(v);
  if (!tests.length || !info) notFound();

  return <VolumeView module={module} volume={info} tests={tests} />;
}
