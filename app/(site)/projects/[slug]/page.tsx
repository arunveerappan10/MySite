import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Trophy } from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { CredentialLink } from "@/components/site/credential-link";
import { PhotoGallery } from "@/components/site/photo-gallery";
import { PROJECT_TYPE_LABELS, personalProjectHref, sectionHref } from "@/lib/constants";
import { getProfile } from "@/lib/queries/profile";
import { getPersonalProjectBySlug } from "@/lib/queries/personal-projects";
import { getSections } from "@/lib/queries/sections";
import { getSettings } from "@/lib/queries/settings";
import { GENERATED_OG_IMAGE } from "@/lib/seo";

type PageProps = { params: Promise<{ slug: string }> };

/** The project, or null when it is missing, unpublished, or its section is hidden — in
 * every one of those cases the page does not exist. */
async function getVisibleProject(slug: string) {
  const [sections, project] = await Promise.all([getSections(), getPersonalProjectBySlug(slug)]);
  const sectionShown = sections.some((section) => section.key === "personal_projects");
  return sectionShown ? project : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const [project, profile, settings] = await Promise.all([
    getVisibleProject(slug),
    getProfile(),
    getSettings(),
  ]);
  if (!project) return {};

  const title = `${project.title} — ${profile.full_name}`;
  const path = personalProjectHref(project.slug);
  const image = project.image_url ?? settings.og_image_url ?? GENERATED_OG_IMAGE;
  return {
    title,
    description: project.summary,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: project.summary,
      url: path,
      siteName: settings.site_title,
      type: "article",
      images: [{ url: image }],
    },
  };
}

export default async function PersonalProjectPage({ params }: PageProps) {
  const { slug } = await params;
  const project = await getVisibleProject(slug);
  if (!project) notFound();

  const paragraphs = project.description.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const facts = [
    { label: "Event", value: project.event_name },
    { label: "Result", value: project.result },
    { label: "Team & role", value: project.team_role },
    { label: "When", value: project.date_label },
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact.value));
  const links = [
    { href: project.github_url, label: "GitHub", aria: `${project.title} on GitHub` },
    { href: project.demo_url, label: "Live demo", aria: `Live demo of ${project.title}` },
    { href: project.video_url, label: "Demo video", aria: `Demo video of ${project.title}` },
    { href: project.submission_url, label: "Submission", aria: `${project.title} submission page` },
  ].filter((link): link is { href: string; label: string; aria: string } => Boolean(link.href));
  const photos = project.photos ?? [];

  return (
    <article className="py-16 md:py-24">
      <Link
        href={sectionHref("personal_projects")}
        className="group inline-flex items-center gap-2 font-mono-tight text-[11px] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
        All projects
      </Link>

      <FadeIn className="mt-10 max-w-4xl">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono-tight text-xs uppercase tracking-[0.25em] text-muted-foreground flex items-center gap-3">
            <span aria-hidden className="inline-block h-px w-6 bg-primary" />
            {PROJECT_TYPE_LABELS[project.project_type]}
          </span>
          {project.result && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/5 px-3 py-1 font-mono-tight text-[11px] uppercase tracking-[0.16em] text-primary">
              <Trophy aria-hidden className="h-3.5 w-3.5" />
              {project.result}
            </span>
          )}
        </div>
        <h1 className="mt-6 font-display text-4xl md:text-6xl tracking-tight leading-[1.05]">
          {project.title}
        </h1>
        <p className="mt-6 text-lg md:text-xl text-muted-foreground leading-relaxed">{project.summary}</p>
      </FadeIn>

      <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="max-w-3xl">
          {project.image_url && (
            <FadeIn className="mb-12">
              {/* Fills the left column at its own shape, beside the facts panel — never
                  cropped; a tall image stops at 26rem and is letterboxed. unoptimized
                  serves the original file, so a large screenshot stays sharp. */}
              <figure className="rounded-2xl border border-[color:var(--hairline)] bg-card p-4 md:p-5">
                <Image
                  src={project.image_url}
                  alt={`${project.title} cover`}
                  width={1200}
                  height={675}
                  unoptimized
                  priority
                  className="block h-auto max-h-[26rem] w-full rounded-lg object-contain"
                />
              </figure>
            </FadeIn>
          )}

          <div className="space-y-5 text-[15px] md:text-base text-foreground/90 leading-relaxed">
            {paragraphs.map((paragraph, i) => (
              <p key={i} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>

          {project.features.length > 0 && (
            <section className="mt-12">
              <h2 className="font-mono-tight text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
                Key features
              </h2>
              <ul className="mt-5 space-y-3">
                {project.features.map((feature) => (
                  <li key={feature} className="flex gap-3 text-[15px] text-muted-foreground leading-relaxed">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-primary" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="h-fit space-y-8 rounded-2xl border border-[color:var(--hairline)] bg-card p-6 md:p-7 lg:sticky lg:top-24">
          {facts.length > 0 && (
            <dl className="space-y-4">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="font-mono-tight text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                    {fact.label}
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div>
            <h2 className="font-mono-tight text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              Built with
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {project.tech_stack.map((tech) => (
                <li
                  key={tech}
                  className="text-[10px] font-mono-tight uppercase tracking-[0.15em] px-2.5 py-1 rounded-full border border-[color:var(--hairline)] text-foreground/80"
                >
                  {tech}
                </li>
              ))}
            </ul>
          </div>

          {(links.length > 0 || photos.length > 0) && (
            <div className="flex flex-col items-start gap-3 border-t border-[color:var(--hairline)] pt-6">
              <PhotoGallery
                source="project"
                id={project.id}
                count={photos.length}
                locked={project.photos_locked}
                title={project.title}
              />
              {links.map((link) => (
                <CredentialLink key={link.label} href={link.href} label={link.label} ariaLabel={link.aria} />
              ))}
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
