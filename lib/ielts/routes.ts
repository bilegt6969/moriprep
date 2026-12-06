import { IELTS_MODULES, type IeltsModule } from "@/types/ielts";

export const isIeltsModule = (v: string): v is IeltsModule =>
  (IELTS_MODULES as readonly string[]).includes(v);

/** "3" -> 3; anything but a plain positive integer -> null. */
export function parsePositiveInt(v: string): number | null {
  return /^[1-9]\d{0,3}$/.test(v) ? Number(v) : null;
}
