import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// The canonical host. moriprep.xyz redirects here.
export const baseUrl = "https://www.moriprep.xyz";
