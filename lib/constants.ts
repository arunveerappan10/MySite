export const STORAGE_BUCKETS = {
  media: "media",
  documents: "documents",
  /** Gallery photos. Not publicly readable: visitors get short-lived signed URLs from
   * loadGallery, and a locked gallery's URLs are signed only for a visitor with a code. */
  privatePhotos: "private-photos",
} as const;

export const SECTION_KEYS = [
  "about",
  "work",
  "personal_projects",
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

/** Kinds of personal project, stored in personal_projects.project_type. */
export const PROJECT_TYPES = ["hackathon", "personal", "open_source"] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  hackathon: "Hackathon",
  personal: "Personal",
  open_source: "Open source",
};

/** A personal project's own page. */
export function personalProjectHref(slug: string): string {
  return `/projects/${slug}`;
}

/** Mutable tuple (not `as const`) — Framer Motion's `Easing` type rejects readonly tuples. */
export const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export interface RateLimitRule {
  windowMinutes: number;
  maxRequests: number;
  /** Stored in rate_limit_hits.route, so each form counts separately. */
  route: string;
}

export const RATE_LIMIT = {
  windowMinutes: 10,
  maxRequests: 3,
  route: "contact",
} as const satisfies RateLimitRule;

/** Visitors asking for a photo access code. */
export const PHOTO_REQUEST_RATE_LIMIT = {
  windowMinutes: 10,
  maxRequests: 3,
  route: "photo-request",
} as const satisfies RateLimitRule;

/** Attempts at entering a code: generous for typos, far too few to guess a 12-character
 * code. */
export const PHOTO_CODE_RATE_LIMIT = {
  windowMinutes: 10,
  maxRequests: 10,
  route: "photo-code",
} as const satisfies RateLimitRule;

/** How long an approved visitor's code works, offered when the admin issues one. */
export const PHOTO_CODE_DURATIONS = [
  { days: 1, label: "1 day" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
] as const;
export const DEFAULT_PHOTO_CODE_DAYS = 7;

/** What a photo gallery belongs to — a volunteering entry or a personal project. */
export const GALLERY_SOURCES = ["volunteering", "project"] as const;
export type GallerySource = (typeof GALLERY_SOURCES)[number];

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
