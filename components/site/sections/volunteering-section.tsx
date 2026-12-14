import Image from "next/image";
import { HeartHandshake, MapPin } from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { CredentialLink } from "@/components/site/credential-link";
import { SectionHeading } from "@/components/site/section-heading";
import type { SectionRow, VolunteeringEntryRow } from "@/lib/types";

interface VolunteeringSectionProps {
  section: SectionRow;
  entries: VolunteeringEntryRow[];
}

export function VolunteeringSection({ section, entries }: VolunteeringSectionProps) {
  if (entries.length === 0) return null;

  return (
    <section id={section.key} className="py-24 md:py-32 border-b border-[color:var(--hairline)]">
      <SectionHeading eyebrow={section.eyebrow} heading={section.heading} />
      <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {entries.map((entry, i) => (
          <li key={entry.id} className="flex">
            <FadeIn
              delay={i * 0.11}
              className="shine-on-hover group relative flex w-full flex-col overflow-hidden border border-[color:var(--hairline)] rounded-2xl bg-card hover:border-primary/50 hover:-translate-y-1 hover:shadow-[0_20px_50px_-25px_var(--primary)] transition-all duration-500 ease-out"
            >
              {entry.image_url && (
                <div className="relative aspect-[16/9] overflow-hidden border-b border-[color:var(--hairline)]">
                  <Image
                    src={entry.image_url}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
              )}

              <div className="flex flex-1 flex-col p-6 md:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/5 px-3 py-1 font-mono-tight text-[10px] uppercase tracking-[0.2em] text-primary">
                    <HeartHandshake aria-hidden className="h-3 w-3" />
                    {entry.cause}
                  </span>
                  <span className="font-mono-tight text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    {entry.period_label}
                  </span>
                </div>

                <h3 className="mt-5 font-display text-xl md:text-2xl leading-snug tracking-tight transition-colors duration-500 group-hover:text-primary">
                  {entry.role}
                </h3>
                <p className="mt-1 text-sm text-foreground">{entry.organization}</p>
                {entry.location && (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin aria-hidden className="h-3 w-3" />
                    {entry.location}
                  </p>
                )}

                <p className="mt-4 whitespace-pre-line text-sm text-muted-foreground leading-relaxed">
                  {entry.description}
                </p>

                {entry.highlights.length > 0 && (
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    {entry.highlights.map((highlight) => (
                      <div
                        key={highlight.label}
                        className="rounded-xl border border-[color:var(--hairline)] bg-background/60 p-3 group-hover:border-primary/35 transition-colors duration-500"
                      >
                        <div className="font-display text-xl leading-none text-foreground">
                          {highlight.value}
                        </div>
                        <div className="mt-2 font-mono-tight text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                          {highlight.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {(entry.link_url || entry.proof_url) && (
                  <div className="mt-auto pt-5">
                    <div className="flex w-full flex-wrap gap-5 border-t border-[color:var(--hairline)] pt-4">
                      {entry.link_url && (
                        <CredentialLink
                          href={entry.link_url}
                          label="Website"
                          ariaLabel={`Visit ${entry.organization}'s website`}
                        />
                      )}
                      {entry.proof_url && (
                        <CredentialLink
                          href={entry.proof_url}
                          label="Certificate"
                          ariaLabel={`View certificate for ${entry.role} at ${entry.organization}`}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </FadeIn>
          </li>
        ))}
      </ul>
    </section>
  );
}
