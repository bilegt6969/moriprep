import { VolumeView } from "@/components/ielts/volume-view";
import { MODULE_META } from "@/components/ielts/module-meta";
import { getVolume, listTests, listVolumes } from "@/lib/ielts/content";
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

  // Other books to keep browsing: newest Cambridge books first, then ours.
  const others = listVolumes()
    .filter((o) => o.number !== v)
    .sort((a, b) =>
      a.series === b.series ? b.number - a.number : a.series === "cambridge" ? -1 : 1,
    );

  return (
    <VolumeView module={module} volume={info} tests={tests} others={others} />
  );
}
