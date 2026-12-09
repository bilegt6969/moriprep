/**
 * Server-side access to IELTS tests. Import this only from server components
 * and route handlers: the tests it returns include the answer keys. Pages
 * pass `getPublicTestAt(...)` (keys removed) to client components.
 */

import { IELTS_TESTS } from "@/data/ielts";
import { volumeInfo } from "@/data/ielts/volumes";
import type {
  IeltsModule,
  IeltsTest,
  IeltsTestSummary,
  IeltsVolume,
  PublicIeltsTest,
} from "@/types/ielts";
import { summarizeTest, toPublicTest } from "./public";
import { validateTest } from "./validate";

function load(): IeltsTest[] {
  const errors = IELTS_TESTS.flatMap(validateTest);
  const ids = IELTS_TESTS.map((t) => t.id);
  ids.forEach((id, i) => {
    if (ids.indexOf(id) !== i) errors.push(`${id}: duplicate test id`);
  });
  const routes = IELTS_TESTS.map((t) => `${t.module}/${t.volume}/${t.testNo}`);
  routes.forEach((r, i) => {
    if (routes.indexOf(r) !== i)
      errors.push(`${r}: two tests share this module, volume and test number`);
  });
  if (errors.length) {
    throw new Error(`Invalid IELTS content:\n  ${errors.join("\n  ")}`);
  }
  return [...IELTS_TESTS].sort(
    (a, b) =>
      a.volume - b.volume ||
      a.module.localeCompare(b.module) ||
      a.testNo - b.testNo,
  );
}

const TESTS = load();

export function getTest(id: string): IeltsTest | null {
  return TESTS.find((t) => t.id === id) ?? null;
}

export function getTestAt(
  module: IeltsModule,
  volume: number,
  testNo: number,
): IeltsTest | null {
  return (
    TESTS.find(
      (t) => t.module === module && t.volume === volume && t.testNo === testNo,
    ) ?? null
  );
}

export function getPublicTestAt(
  module: IeltsModule,
  volume: number,
  testNo: number,
): PublicIeltsTest | null {
  const test = getTestAt(module, volume, testNo);
  return test ? toPublicTest(test) : null;
}

export function listTests(filter?: {
  module?: IeltsModule;
  volume?: number;
}): IeltsTestSummary[] {
  return TESTS.filter(
    (t) =>
      (!filter?.module || t.module === filter.module) &&
      (!filter?.volume || t.volume === filter.volume),
  ).map(summarizeTest);
}

export function getVolume(number: number): IeltsVolume | null {
  return listVolumes().find((v) => v.number === number) ?? null;
}

export function listVolumes(): IeltsVolume[] {
  const byNumber = new Map<number, IeltsVolume>();
  for (const t of TESTS) {
    const v = byNumber.get(t.volume) ?? {
      number: t.volume,
      ...volumeInfo(t.volume),
      attribution: t.source.attribution,
      modules: { reading: 0, listening: 0, writing: 0 },
    };
    v.modules[t.module] += 1;
    byNumber.set(t.volume, v);
  }
  return [...byNumber.values()].sort((a, b) => a.number - b.number);
}
