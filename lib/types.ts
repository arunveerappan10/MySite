import type { ProjectType, SectionKey } from "@/lib/constants";

/** Shared shape for jsonb `{label,value}[]` columns (hero stats, project metrics, experience highlights). */
export interface KeyValue {
  label: string;
  value: string;
}

interface Orderable {
  position: number;
  is_published: boolean;
}

interface Timestamped {
  created_at: string;
  updated_at: string;
}

export interface SettingsRow extends Pick<Timestamped, "updated_at"> {
  id: 1;
  site_title: string;
  site_description: string;
  og_image_url: string | null;
  resume_file_url: string | null;
  /** Short blurb under the name in the footer — distinct copy from profile.hero_subheading. */
  footer_bio: string;
  /** Bottom-bar signature line, e.g. "Designed with restraint". */
  footer_tagline: string;
  nav_cta_label: string;
  nav_cta_href: string;
}

export interface ProfileRow extends Pick<Timestamped, "updated_at"> {
  id: 1;
  full_name: string;
  hero_accent_word: string;
  hero_eyebrow: string;
  hero_subheading: string;
  hero_stats: KeyValue[];
  about_summary: string;
  email: string;
  phone: string | null;
  location: string | null;
  availability_note: string | null;
  contact_intro: string;
  image_url: string | null;
}

export interface SectionRow extends Timestamped {
  id: string;
  key: SectionKey;
  eyebrow: string;
  /** Supports `{{word}}` inline markup — see lib/accent-heading.ts */
  heading: string;
  nav_label: string | null;
  position: number;
  is_published: boolean;
}

export interface SocialLinkRow extends Orderable, Timestamped {
  id: string;
  platform: string;
  label: string;
  url: string;
  icon: string | null;
}

export interface ProjectRow extends Orderable, Timestamped {
  id: string;
  title: string;
  tag: string;
  problem: string;
  role: string;
  approach: string;
  outcome: string;
  metrics: KeyValue[];
  image_url: string | null;
}

/** A personal or hackathon build — distinct from ProjectRow, the Work section's client
 * case studies. Rendered as a home-page card and at /projects/<slug>. */
export interface PersonalProjectRow extends Orderable, Timestamped {
  id: string;
  title: string;
  /** URL name for /projects/<slug>; lowercase words joined by hyphens. */
  slug: string;
  project_type: ProjectType;
  date_label: string;
  /** One line, shown on the homepage. */
  summary: string;
  description: string;
  tech_stack: string[];
  event_name: string | null;
  /** e.g. "Winner" or "Top 10 of 300 teams". */
  result: string | null;
  /** e.g. "Team of 4 · Backend lead". */
  team_role: string | null;
  features: string[];
  /** Cover on the project's own page, at a medium size (not on the home-page card). */
  image_url: string | null;
  /** Gallery photos (private-photos bucket addresses, or media for photos uploaded before
   * the bucket existed), opened full-screen from "View Photos". */
  photos: string[];
  /** When true, only visitors with an access code from the admin can open the photos. */
  photos_locked: boolean;
  github_url: string | null;
  demo_url: string | null;
  video_url: string | null;
  submission_url: string | null;
}

export interface ExperienceEntryRow extends Orderable, Timestamped {
  id: string;
  company: string;
  domain: string;
  role_title: string;
  period_label: string;
  duration_label: string;
  impact_bullets: string[];
  highlights: KeyValue[];
  tech_stack: string[];
  image_url: string | null;
}

export interface SkillGroupRow extends Orderable, Timestamped {
  id: string;
  group_name: string;
  icon: string;
  items: string[];
  image_url: string | null;
}

export interface RecognitionRow extends Orderable, Timestamped {
  id: string;
  icon: string;
  title: string;
  body: string;
  image_url: string | null;
  /** Uploaded proof file (documents/media bucket) or an external link. */
  proof_url: string | null;
}

export interface CertificationRow extends Orderable, Timestamped {
  id: string;
  name: string;
  issuer: string;
  credential_id: string;
  validity_label: string;
  verify_url: string | null;
  /** Uploaded proof file (documents/media bucket) or an external link. */
  proof_url: string | null;
  image_url: string | null;
}

export interface EducationEntryRow extends Orderable, Timestamped {
  id: string;
  school: string;
  degree: string;
  period_label: string;
  score_label: string;
  image_url: string | null;
}

export interface VolunteeringEntryRow extends Orderable, Timestamped {
  id: string;
  organization: string;
  role: string;
  /** Short cause tag, e.g. "Education" or "Environment". */
  cause: string;
  period_label: string;
  description: string;
  location: string | null;
  /** Impact figures, e.g. { label: "Hours", value: "40+" }. Up to 4. */
  highlights: KeyValue[];
  /** Cover image or organisation logo, shown beside the entry. */
  image_url: string | null;
  /** Gallery photos (private-photos bucket addresses, or media for photos uploaded before
   * the bucket existed), opened full-screen from the entry's "View Photos" link. */
  photos: string[];
  /** When true, only visitors with an access code from the admin can open the photos. */
  photos_locked: boolean;
  /** Uploaded proof file (documents/media bucket) or an external link. */
  proof_url: string | null;
  /** The organisation's or event's own page. */
  link_url: string | null;
}

export interface InterestRow extends Orderable, Timestamped {
  id: string;
  label: string;
  icon: string;
  /** Tile prompt inviting a click, e.g. "Play a game?". Falls back to "View details". */
  cue_label: string | null;
  /** Outbound CTA — e.g. a chess.com profile to challenge from. */
  link_url: string | null;
  link_label: string | null;
  /** Rows shown in the interest's dialog, e.g. volunteering events attended. */
  details: KeyValue[];
  image_url: string | null;
}

export interface TestimonialRow extends Orderable, Timestamped {
  id: string;
  author_name: string;
  author_role: string | null;
  quote: string;
  image_url: string | null;
  rating: number | null;
}

export type PhotoAccessRequestStatus = "pending" | "approved" | "declined";

export interface PhotoAccessRequestRow {
  id: string;
  name: string;
  email: string;
  reason: string;
  /** The page the visitor asked from, e.g. "/volunteering". */
  page_path: string | null;
  status: PhotoAccessRequestStatus;
  created_at: string;
  decided_at: string | null;
}

/** An issued code, as the admin sees it. The hash never leaves the server. */
export interface PhotoAccessCodeRow {
  id: string;
  request_id: string | null;
  /** Who the code is for, e.g. "Priya, recruiter at Acme". */
  label: string;
  email: string | null;
  expires_at: string;
  revoked_at: string | null;
  last_used_at: string | null;
  created_at: string;
}

export interface EnquiryRow {
  id: string;
  name: string;
  email: string;
  message: string;
  status: "new" | "read" | "archived";
  ip_hash: string | null;
  user_agent: string | null;
  turnstile_verified: boolean;
  created_at: string;
}
