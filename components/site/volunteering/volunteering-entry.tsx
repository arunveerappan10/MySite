import Image from "next/image";
import { HeartHandshake, MapPin } from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { CredentialLink } from "@/components/site/credential-link";
import { PhotoGallery } from "@/components/site/photo-gallery";
import type { VolunteeringEntryRow } from "@/lib/types";

interface VolunteeringEntryProps {
  entry: VolunteeringEntryRow;
  index: number;
}

/** One volunteering entry on /volunteering, rendered as an <li> of the page's list: the story on the left, cover image and impact
 * figures in a side panel that only appears when either exists. */
export function VolunteeringEntry({ entry, index }: VolunteeringEntryProps) {
  const photos = entry.photos ?? [];
  const hasAside = Boolean(entry.image_url) || entry.highlights.length > 0;
  const hasActions = photos.length > 0 || Boolean(entry.link_url) || Boolean(entry.proof_url);

  return (
    <FadeIn
      as="li"
      delay={index * 0.1}
      className="shine-on-hover group relative overflow-hidden border border-[color:var(--hairline)] rounded-2xl bg-card hover:border-primary/50 hover:shadow-[0_28px_70px_-36px_var(--primary)] transition-all duration-500"
    >
      <span
        aria-hidden
        className="absolute left-0 top-0 bottom-0 w-[3px] bg-primary origin-top scale-y-0 group-hover:scale-y-100 transition-transform duration-700 ease-out"
      />
      <article className={hasAside ? "grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_18rem]" : undefined}>
        <div className="p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/5 px-3 py-1 font-mono-tight text-[10px] uppercase tracking-[0.2em] text-primary">
              <HeartHandshake aria-hidden className="h-3 w-3" />
              {entry.cause}
            </span>
            <span className="font-mono-tight text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              {entry.period_label}
            </span>
            {entry.location && (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin aria-hidden className="h-3 w-3" />
                {entry.location}
              </span>
            )}
          </div>

          <h2 className="mt-5 font-display text-2xl md:text-3xl leading-tight tracking-tight transition-colors duration-500 group-hover:text-primary">
            {entry.role}
          </h2>
          <p className="mt-1 text-base text-foreground">{entry.organization}</p>

          <p className="mt-5 max-w-3xl whitespace-pre-line text-sm md:text-[15px] text-muted-foreground leading-relaxed">
            {entry.description}
          </p>

          {hasActions && (
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[color:var(--hairline)] pt-5">
              <PhotoGallery
                source="volunteering"
                id={entry.id}
                count={photos.length}
                locked={entry.photos_locked}
                title={`${entry.role} · ${entry.organization}`}
              />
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
          )}
        </div>

        {hasAside && (
          <aside className="space-y-4 border-t lg:border-t-0 lg:border-l border-[color:var(--hairline)] bg-background/45 p-6 md:p-8">
            {entry.image_url && (
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[color:var(--hairline)]">
                <Image
                  src={entry.image_url}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 18rem, 100vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>
            )}
            {entry.highlights.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {entry.highlights.map((highlight) => (
                  <div
                    key={highlight.label}
                    className="rounded-xl border border-[color:var(--hairline)] bg-card p-4 group-hover:border-primary/35 transition-colors duration-500"
                  >
                    <div className="font-display text-2xl leading-none text-foreground">
                      {highlight.value}
                    </div>
                    <div className="mt-2 font-mono-tight text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                      {highlight.label}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}
      </article>
    </FadeIn>
  );
}
