import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { VolunteeringEntry } from "@/components/site/volunteering/volunteering-entry";
import { parseAccentedHeading } from "@/lib/accent-heading";
import { GENERATED_OG_IMAGE } from "@/lib/seo";
import { getProfile } from "@/lib/queries/profile";
import { getSections } from "@/lib/queries/sections";
import { getSettings } from "@/lib/queries/settings";
import { getVolunteeringEntries } from "@/lib/queries/volunteering";

const PATH = "/volunteering";

/** The published `volunteering` section row, or null when it is hidden in the admin —
 * in which case this page does not exist. */
async function getVolunteeringSection() {
  const sections = await getSections();
  return sections.find((section) => section.key === "volunteering") ?? null;
}

export async function generateMetadata(): Promise<Metadata> {
  const [section, profile, settings] = await Promise.all([
    getVolunteeringSection(),
    getProfile(),
    getSettings(),
  ]);
  if (!section) return {};

  const title = `${section.eyebrow} — ${profile.full_name}`;
  const description = `${section.eyebrow} by ${profile.full_name}.`;
  return {
    title,
    description,
    alternates: { canonical: PATH },
    openGraph: {
      title,
      description,
      url: PATH,
      siteName: settings.site_title,
      type: "website",
      images: [{ url: settings.og_image_url ?? GENERATED_OG_IMAGE }],
    },
  };
}

export default async function VolunteeringPage() {
  const [section, entries] = await Promise.all([getVolunteeringSection(), getVolunteeringEntries()]);
  if (!section) notFound();

  return (
    <div className="py-16 md:py-24">
      <Link
        href="/#interests"
        className="group inline-flex items-center gap-2 font-mono-tight text-[11px] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
        Back to home
      </Link>

      <FadeIn className="mt-10 mb-14 md:mb-20 max-w-4xl">
        <div className="font-mono-tight text-xs uppercase tracking-[0.25em] text-muted-foreground flex items-center gap-3">
          <span aria-hidden className="inline-block h-px w-6 bg-primary" />
          {section.eyebrow}
        </div>
        <h1 className="mt-6 font-display text-4xl md:text-6xl tracking-tight leading-[1.05]">
          {parseAccentedHeading(section.heading)}
        </h1>
      </FadeIn>

      {entries.length > 0 ? (
        <ol className="space-y-6">
          {entries.map((entry, i) => (
            <VolunteeringEntry key={entry.id} entry={entry} index={i} />
          ))}
        </ol>
      ) : (
        <p className="text-muted-foreground">Nothing to show here yet.</p>
      )}
    </div>
  );
}
