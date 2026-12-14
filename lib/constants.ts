export const STORAGE_BUCKETS = {
  media: "media",
  documents: "documents",
} as const;

export const SECTION_KEYS = [
  "about",
  "work",
  "experience",
  "skills",
  "recognition",
  "testimonials",
  "certifications",
  "education",
  "volunteering",
  "interests",
  "contact",
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

/** Sections that live on their own page instead of the home page. The home page renders
 * nothing for these keys, and nav/footer links point at the page rather than an anchor.
 * The section row still supplies the page's heading, nav label, and shown/hidden state. */
export const SECTION_PAGES: Partial<Record<SectionKey, string>> = {
  volunteering: "/volunteering",
};

/** Where a nav or footer link for a section goes. "/#key" rather than "#key" so the link
 * still works from a page other than the home page. */
export function sectionHref(key: SectionKey): string {
  return SECTION_PAGES[key] ?? `/#${key}`;
}

/** Mutable tuple (not `as const`) — Framer Motion's `Easing` type rejects readonly tuples. */
export const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const RATE_LIMIT = {
  windowMinutes: 10,
  maxRequests: 3,
  route: "contact",
} as const;

const PLATFORM_LABELS: Record<string, string> = {
  linkedin: "LinkedIn",
  github: "GitHub",
  twitter: "Twitter",
  x: "X",
  instagram: "Instagram",
  youtube: "YouTube",
  dribbble: "Dribbble",
  behance: "Behance",
  medium: "Medium",
  website: "Website",
};

export function platformLabel(platform: string): string {
  return PLATFORM_LABELS[platform.toLowerCase()] ?? platform.charAt(0).toUpperCase() + platform.slice(1);
}
