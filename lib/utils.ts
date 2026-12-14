import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** True for a path on this site ("/volunteering", "/#contact"), false for an external URL.
 * A leading "//" is protocol-relative — another host — so it does not count. */
export function isSitePath(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//");
}
